import React, { useState, useRef, useEffect } from "react";
// Lucide-react se saare asli Spotify wale icons + Offline Download icons import kar rahe hain
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  VolumeX,
  Home,
  Search,
  Library,
  Heart,
  ListMusic,
  Clock,
  ChevronLeft,
  ChevronRight,
  Download,
  CheckCircle
} from "lucide-react";
import { songsList } from "./songsData";
import "./App.css";

export default function App() {
  // === 1. APP KI STATES (Data yaad rakhne ke liye) ===
  const [currentIndex, setCurrentIndex] = useState(0); // Kaunsa gaana baj raha hai
  const [isPlaying, setIsPlaying] = useState(false);   // Play hai ya Pause
  const [currentTime, setCurrentTime] = useState(0);   // Gaana kitne second chala hai
  const [duration, setDuration] = useState(0);         // Gaane ki total lambai
  const [volume, setVolume] = useState(1);             // Awaaz (0 se 1)
  const [isMuted, setIsMuted] = useState(false);       // Mute hai ya nahi
  const [searchQuery, setSearchQuery] = useState("");  // Search bar ka text
  const [isShuffle, setIsShuffle] = useState(false);   // Random song mode
  const [isRepeat, setIsRepeat] = useState(false);     // Repeat song mode
  const [likedSongs, setLikedSongs] = useState([]);    // Liked gaano ki IDs
  const [downloadedSongs, setDownloadedSongs] = useState([]); // App ke andar offline save huye gaano ki IDs
  const [activeTab, setActiveTab] = useState("home");  // 'home' ya 'liked' tab
  const [selectedCategory, setSelectedCategory] = useState("all"); // Category filter

  // Upar dikhne wale 7 Category Boxes ki list (Aapke rakhe huye naamon ke saath)
  const categories = [
    { id: "all", name: "🎵 All Songs", color: "#1ed760" },
    { id: "sad", name: "💔 Lofi Songs", color: "#3b82f6" },
    { id: "romantic", name: "❤️ fresh Songs", color: "#ec4899" },
    { id: "dj", name: "🎧 DJ Songs", color: "#a855f7" },
    { id: "motivation", name: "🔥 Motivation", color: "#f97316" },
    { id: "marathi", name: "🚩 Marathi Songs", color: "#eab308" },
    { id: "god", name: "🔱 God Songs", color: "#06b6d4" }
  ];

  const audioRef = useRef(null);
  const currentSong = songsList[currentIndex];

  // === 2. GAANA BADALNE PAR AUTO-PLAY ===
  useEffect(() => {
    if (isPlaying) {
      audioRef.current.play();
    }
  }, [currentIndex]);

  // === 3. PLAYER CONTROLS (Play, Pause, Next, Prev) ===
  const togglePlayPause = () => {
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    if (isRepeat) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
      return;
    }

    if (isShuffle) {
      const randomIndex = Math.floor(Math.random() * songsList.length);
      setCurrentIndex(randomIndex);
    } else {
      setCurrentIndex((prev) => (prev + 1) % songsList.length);
    }
    setIsPlaying(true);
  };

  const handlePrev = () => {
    if (audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }
    setCurrentIndex((prev) => (prev === 0 ? songsList.length - 1 : prev - 1));
    setIsPlaying(true);
  };

  const selectSong = (index) => {
    setCurrentIndex(index);
    setIsPlaying(true);
  };

  // === 4. LIKE (HEART) AUR APP-ONLY OFFLINE SAVE LOGIC ===
  const toggleLike = (e, songId) => {
    e.stopPropagation();
    if (likedSongs.includes(songId)) {
      setLikedSongs(likedSongs.filter((id) => id !== songId));
    } else {
      setLikedSongs([...likedSongs, songId]);
    }
  };

  // Gaane ko sirf App ke andar Offline Cache mein save karne ka function (Phone storage mein download nahi hoga)
  const handleDownloadOffline = async (e, song) => {
    e.stopPropagation();
    try {
      const cache = await caches.open("offline-songs-cache");
      await cache.add(song.file);

      if (!downloadedSongs.includes(song.id)) {
        setDownloadedSongs([...downloadedSongs, song.id]);
      }
    } catch (err) {
      alert("Offline save karne mein dikkat aayi, internet check karein.");
    }
  };

  // === 5. SEEK BAR AUR VOLUME LOGIC ===
  const handleTimeUpdate = () => {
    setCurrentTime(audioRef.current.currentTime);
    setDuration(audioRef.current.duration || 0);
  };

  const handleSeek = (e) => {
    const newTime = Number(e.target.value);
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolume = (e) => {
    const newVolume = Number(e.target.value);
    audioRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (isMuted) {
      audioRef.current.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      audioRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const formatTime = (timeInSeconds) => {
    if (isNaN(timeInSeconds)) return "0:00";
    const mins = Math.floor(timeInSeconds / 60);
    const secs = Math.floor(timeInSeconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  // === 6. SEARCH, TAB AUR CATEGORY FILTER ===
  const baseSongs =
    activeTab === "liked"
      ? songsList.filter((song) => likedSongs.includes(song.id))
      : selectedCategory === "all"
      ? songsList
      : songsList.filter((song) => song.category === selectedCategory);

  const displayedSongs = baseSongs.filter(
    (song) =>
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );
  return (
    <div className="spotify-container">
      {/* Asli Audio Element (Hidden) */}
      <audio
        ref={audioRef}
        src={currentSong.file}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onEnded={handleNext}
      />

      {/* === UPAR KA MAIN HISSA (3 Columns) === */}
      <div className="main-body">
        
        {/* COLUMN 1: LEFT SIDEBAR */}
        <aside className="left-sidebar">
          <div className="sidebar-box">
            <div className="spotify-brand">
              <img
                src="/logo.png"
                alt="Logo"
                style={{ width: "30px", height: "30px", borderRadius: "50%" }}
              />
              <span>My Spotify</span>
            </div>

            <div
              className={`nav-link ${activeTab === "home" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("home");
                setSelectedCategory("all");
              }}
            >
              <Home size={22} />
              <span>Home</span>
            </div>

            <div
              className="nav-link"
              onClick={() => document.getElementById("search-input").focus()}
            >
              <Search size={22} />
              <span>Search</span>
            </div>
          </div>

          <div className="sidebar-box library-box">
            <div className="library-header">
              <Library size={22} />
              <span>Your Library</span>
            </div>

            <div
              className={`playlist-item ${activeTab === "liked" ? "active-playlist" : ""}`}
              onClick={() => setActiveTab("liked")}
            >
              <div className="liked-icon-box">
                <Heart size={18} fill="white" color="white" />
              </div>
              <div>
                <p className="playlist-title">Liked Songs</p>
                <p className="playlist-sub">Playlist • {likedSongs.length} songs</p>
              </div>
            </div>

            <div
              className={`playlist-item ${activeTab === "home" ? "active-playlist" : ""}`}
              onClick={() => {
                setActiveTab("home");
                setSelectedCategory("all");
              }}
            >
              <div className="all-songs-icon-box">
                <ListMusic size={18} color="#1ed760" />
              </div>
              <div>
                <p className="playlist-title">My Local Songs</p>
                <p className="playlist-sub">Folder • {songsList.length} songs</p>
              </div>
            </div>
          </div>
        </aside>

        {/* COLUMN 2: CENTER MAIN VIEW */}
        <main className="center-view">
          <header className="center-header">
            <div className="nav-arrows">
              <button
                onClick={() => {
                  setActiveTab("home");
                  setSelectedCategory("all");
                }}
                className="circle-btn"
              >
                <ChevronLeft size={20} />
              </button>
              <button onClick={() => setActiveTab("liked")} className="circle-btn">
                <ChevronRight size={20} />
              </button>
            </div>

            <div className="search-bar">
              <Search size={18} color="#b3b3b3" />
              <input
                id="search-input"
                type="text"
                placeholder="What do you want to play?"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </header>

          <div className="section-header">
            <h1>{activeTab === "liked" ? "Liked Songs" : "Browse Categories"}</h1>
          </div>

          {/* 7 CATEGORY BOXES */}
          {activeTab === "home" && (
            <div className="category-grid">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className={`category-box ${selectedCategory === cat.id ? "active-cat" : ""}`}
                  style={{ borderLeft: `5px solid ${cat.color}` }}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  <span>{cat.name}</span>
                </div>
              ))}
            </div>
          )}

          {/* Song List Table */}
          <div className="tracklist-section">
            <h2>
              {activeTab === "liked"
                ? "Your Favorite Tracks"
                : categories.find((c) => c.id === selectedCategory)?.name}
            </h2>

            {displayedSongs.length === 0 ? (
              <p className="empty-msg">Is category mein abhi koi gaana nahi hai!</p>
            ) : (
              <table className="tracks-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Title</th>
                    <th>Album</th>
                    <th>Like</th>
                    <th>Offline</th>
                    <th><Clock size={16} /></th>
                  </tr>
                </thead>
                <tbody>
                  {displayedSongs.map((song, idx) => {
                    const actualIndex = songsList.findIndex((s) => s.id === song.id);
                    const isCurrent = actualIndex === currentIndex;
                    const isLiked = likedSongs.includes(song.id);
                    const isSavedOffline = downloadedSongs.includes(song.id);

                    return (
                      <tr
                        key={song.id}
                        className={`track-row ${isCurrent ? "active-row" : ""}`}
                        onClick={() => selectSong(actualIndex)}
                      >
                        <td className="track-num">
                          {isCurrent && isPlaying ? "▶" : idx + 1}
                        </td>
                        <td className="track-info">
                          <img src={song.cover} alt={song.title} />
                          <div>
                            <p className="track-title">{song.title}</p>
                            <p className="track-artist">{song.artist}</p>
                          </div>
                        </td>
                        <td className="track-album">{song.album}</td>
                        <td>
                          <button
                            className="heart-btn"
                            onClick={(e) => toggleLike(e, song.id)}
                          >
                            <Heart
                              size={18}
                              fill={isLiked ? "#1ed760" : "none"}
                              color={isLiked ? "#1ed760" : "#b3b3b3"}
                            />
                          </button>
                        </td>
                        {/* App-Only Offline Save Button */}
                        <td>
                          <button
                            className="heart-btn"
                            onClick={(e) => handleDownloadOffline(e, song)}
                            title="Save Offline in App"
                          >
                            {isSavedOffline ? (
                              <CheckCircle size={18} color="#1ed760" />
                            ) : (
                              <Download size={18} color="#b3b3b3" />
                            )}
                          </button>
                        </td>
                        <td className="track-duration">MP3</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </main>
        {/* COLUMN 3: RIGHT SIDEBAR (NOW PLAYING VIEW) */}
        <aside className="right-sidebar">
          <div className="right-header">Now Playing</div>

          <div className="now-playing-card">
            <img src={currentSong.cover} alt={currentSong.title} />
            <div className="now-playing-details">
              <div>
                <h3>{currentSong.title}</h3>
                <p>{currentSong.artist}</p>
              </div>
              <button
                className="heart-btn"
                onClick={(e) => toggleLike(e, currentSong.id)}
              >
                <Heart
                  size={22}
                  fill={likedSongs.includes(currentSong.id) ? "#1ed760" : "none"}
                  color={likedSongs.includes(currentSong.id) ? "#1ed760" : "#b3b3b3"}
                />
              </button>
            </div>
          </div>

          <div className="queue-box">
            <h4>Next in queue</h4>
            {songsList.map((song, idx) => {
              if (idx === currentIndex) return null;
              return (
                <div
                  key={song.id}
                  className="queue-item"
                  onClick={() => selectSong(idx)}
                >
                  <img src={song.cover} alt={song.title} />
                  <div>
                    <p className="q-title">{song.title}</p>
                    <p className="q-artist">{song.artist}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* === NEECHE KA PLAYER BAR === */}
      <footer className="bottom-player">
        {/* Left: Current Song Mini Info */}
        <div className="player-left">
          <img src={currentSong.cover} alt={currentSong.title} />
          <div>
            <h4>{currentSong.title}</h4>
            <p>{currentSong.artist}</p>
          </div>
          <button
            className="heart-btn"
            onClick={(e) => toggleLike(e, currentSong.id)}
          >
            <Heart
              size={18}
              fill={likedSongs.includes(currentSong.id) ? "#1ed760" : "none"}
              color={likedSongs.includes(currentSong.id) ? "#1ed760" : "#b3b3b3"}
            />
          </button>
        </div>

        {/* Center: Controls + Seek Bar */}
        <div className="player-center">
          <div className="control-buttons">
            <button
              onClick={() => setIsShuffle(!isShuffle)}
              className={isShuffle ? "green-active" : ""}
              title="Shuffle"
            >
              <Shuffle size={18} />
            </button>

            <button onClick={handlePrev} title="Previous">
              <SkipBack size={20} fill="currentColor" />
            </button>

            <button onClick={togglePlayPause} className="play-circle" title="Play/Pause">
              {isPlaying ? (
                <Pause size={18} fill="black" />
              ) : (
                <Play size={18} fill="black" />
              )}
            </button>

            <button onClick={handleNext} title="Next">
              <SkipForward size={20} fill="currentColor" />
            </button>

            <button
              onClick={() => setIsRepeat(!isRepeat)}
              className={isRepeat ? "green-active" : ""}
              title="Repeat"
            >
              <Repeat size={18} />
            </button>
          </div>

          <div className="timeline-row">
            <span>{formatTime(currentTime)}</span>
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={currentTime}
              onChange={handleSeek}
              className="spotify-slider"
            />
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Volume Slider */}
        <div className="player-right">
          <button onClick={toggleMute} className="vol-btn">
            {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={handleVolume}
            className="spotify-slider vol-slider"
          />
        </div>
      </footer>
    </div>
  );
}
