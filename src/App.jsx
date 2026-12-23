import React, { useState, useRef, useEffect } from "react";
// Lucide-react se saare icons + naye Download, Check aur Loader icons import kiye hain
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
  CheckCircle2,
  Loader2
} from "lucide-react";
import { songsList } from "./songsData";
import "./App.css";

// Browser ke gupt storage (Cache) ka naam jisme offline gaane save honge
const OFFLINE_CACHE_NAME = "my-spotify-offline-songs-v1";

export default function App() {
  // === 1. APP KI STATES ===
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
  const [activeTab, setActiveTab] = useState("home");  // 'home', 'liked', ya 'offline' tab dikhane ke liye

  // === NAYI OFFLINE STATES ===
  const [savedOfflineIds, setSavedOfflineIds] = useState([]); // Kaunse gaane offline save hain
  const [downloadingId, setDownloadingId] = useState(null);   // Kaunsa gaana abhi download ho raha hai
  const [audioSrc, setAudioSrc] = useState(songsList[0]?.file || ""); // Online ya Offline audio ka link

  const audioRef = useRef(null);
  const currentSong = songsList[currentIndex];

  // === 2. APP KHULTE HI CHECK KAREIN KAUNSE GAANE OFFLINE SAVE HAIN ===
  useEffect(() => {
    checkAllOfflineSongs();
  }, []);

  const checkAllOfflineSongs = async () => {
    if (!("caches" in window)) return;
    try {
      const cache = await caches.open(OFFLINE_CACHE_NAME);
      const savedIds = [];
      for (const song of songsList) {
        // Check karein ki kya gaana browser ki gupt memory mein pehle se hai
        const match = await cache.match(song.file);
        if (match) {
          savedIds.push(song.id);
        }
      }
      setSavedOfflineIds(savedIds);
    } catch (err) {
      console.error("Offline check error:", err);
    }
  };

  // === 3. GAANA BADALNE PAR ONLINE YA OFFLINE MEMORY SE LOAD KAREIN ===
  useEffect(() => {
    let objectUrl = null;

    const loadSongSource = async () => {
      if (!currentSong) return;

      // Pehle check karein ki kya yeh gaana offline memory mein save hai
      if ("caches" in window) {
        const cache = await caches.open(OFFLINE_CACHE_NAME);
        const cachedResponse = await cache.match(currentSong.file);

        if (cachedResponse) {
          // Agar offline save hai, to bina internet ke memory se chalayein
          const blob = await cachedResponse.blob();
          objectUrl = URL.createObjectURL(blob);
          setAudioSrc(objectUrl);
          return;
        }
      }

      // Agar offline save nahi hai, to seedhe Cloudinary se online chalayein
      setAudioSrc(currentSong.file);
    };

    loadSongSource();

    // Purani memory saaf karne ke liye cleanup
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [currentIndex, currentSong]);

  // Jab naya audioSrc taiyar ho jaye aur isPlaying true ho, to play karein
  useEffect(() => {
    if (isPlaying && audioRef.current && audioSrc) {
      audioRef.current.play().catch((e) => console.log("Play interrupted:", e));
    }
  }, [audioSrc]);

  // === 4. IN-APP OFFLINE SAVE / DELETE FUNCTION ===
  const toggleOfflineSave = async (e, song) => {
    e.stopPropagation(); // Row click (gaana bajne) se rokne ke liye

    if (!("caches" in window)) {
      alert("Aapka browser offline saving support nahi karta.");
      return;
    }

    const cache = await caches.open(OFFLINE_CACHE_NAME);

    // Agar gaana pehle se save hai, to use offline memory se delete karein
    if (savedOfflineIds.includes(song.id)) {
      await cache.delete(song.file);
      await cache.delete(song.cover);
      setSavedOfflineIds((prev) => prev.filter((id) => id !== song.id));
      return;
    }

    // Agar save nahi hai, to internet se laakar app ke andar save karein
    try {
      setDownloadingId(song.id);
      await cache.add(song.file);  // MP3 gaana app mein save hoga
      await cache.add(song.cover); // Cover photo bhi offline ke liye save hogi
      setSavedOfflineIds((prev) => [...prev, song.id]);
    } catch (error) {
      alert("Gaana save nahi ho paya. Kripya apna internet connection check karein.");
      console.error("Offline save failed:", error);
    } finally {
      setDownloadingId(null);
    }
  };

  // === 5. MUSIC PLAYER BUTTONS KE FUNCTIONS ===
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

  // === 6. LIKE (HEART) BUTTON KA LOGIC ===
  const toggleLike = (e, songId) => {
    e.stopPropagation();
    if (likedSongs.includes(songId)) {
      setLikedSongs(likedSongs.filter((id) => id !== songId));
    } else {
      setLikedSongs([...likedSongs, songId]);
    }
  };

  // === 7. SEEK BAR AUR VOLUME LOGIC ===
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

  // === 8. SEARCH AUR TAB FILTER (Home / Liked / Offline) ===
  const baseSongs =
    activeTab === "liked"
      ? songsList.filter((song) => likedSongs.includes(song.id))
      : activeTab === "offline"
      ? songsList.filter((song) => savedOfflineIds.includes(song.id))
      : songsList;

  const displayedSongs = baseSongs.filter(
    (song) =>
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );
  return (
    <div className="spotify-container">
      {/* Asli Audio Element (Online aur Offline dono chalayega) */}
      <audio
        ref={audioRef}
        src={audioSrc}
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
              <svg viewBox="0 0 24 24" width="28" height="28" fill="#1ed760">
                <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
              </svg>
              <span>My Spotify</span>
            </div>

            <div
              className={`nav-link ${activeTab === "home" ? "active" : ""}`}
              onClick={() => setActiveTab("home")}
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

            {/* Liked Songs Playlist */}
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

            {/* NAYA TAB: Offline Saved Songs Playlist */}
            <div
              className={`playlist-item ${activeTab === "offline" ? "active-playlist" : ""}`}
              onClick={() => setActiveTab("offline")}
            >
              <div className="offline-icon-box">
                <Download size={18} color="#1ed760" />
              </div>
              <div>
                <p className="playlist-title">Offline Songs</p>
                <p className="playlist-sub">Saved in App • {savedOfflineIds.length} songs</p>
              </div>
            </div>

            {/* All Cloud Songs Playlist */}
            <div
              className={`playlist-item ${activeTab === "home" ? "active-playlist" : ""}`}
              onClick={() => setActiveTab("home")}
            >
              <div className="all-songs-icon-box">
                <ListMusic size={18} color="#1ed760" />
              </div>
              <div>
                <p className="playlist-title">All Cloud Songs</p>
                <p className="playlist-sub">Online • {songsList.length} songs</p>
              </div>
            </div>
          </div>
        </aside>

        {/* COLUMN 2: CENTER MAIN VIEW */}
        <main className="center-view">
          <header className="center-header">
            <div className="nav-arrows">
              <button onClick={() => setActiveTab("home")} className="circle-btn" title="Home">
                <ChevronLeft size={20} />
              </button>
              <button onClick={() => setActiveTab("offline")} className="circle-btn" title="Offline Songs">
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

            {/* Mobile par Offline tab dekhne ke liye button */}
            <button
              className={`mobile-offline-pill ${activeTab === "offline" ? "active-pill" : ""}`}
              onClick={() => setActiveTab(activeTab === "offline" ? "home" : "offline")}
            >
              <Download size={15} />
              Offline ({savedOfflineIds.length})
            </button>
          </header>

          <div className="section-header">
            <h1>
              {activeTab === "liked"
                ? "Liked Songs"
                : activeTab === "offline"
                ? "Offline Saved Songs"
                : "Good evening"}
            </h1>
          </div>

          {activeTab === "home" && (
            <div className="quick-grid">
              {songsList.slice(0, 6).map((song, idx) => (
                <div
                  key={song.id}
                  className="quick-card"
                  onClick={() => selectSong(idx)}
                >
                  <img src={song.cover} alt={song.title} />
                  <span>{song.title}</span>
                  <button className="mini-play-btn">
                    {currentIndex === idx && isPlaying ? (
                      <Pause size={16} fill="black" />
                    ) : (
                      <Play size={16} fill="black" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
          {/* Song List Table */}
          <div className="tracklist-section">
            <h2>
              {activeTab === "liked"
                ? "Your Favorite Tracks"
                : activeTab === "offline"
                ? "Available Without Internet"
                : "All Tracks"}
            </h2>

            {displayedSongs.length === 0 ? (
              <p className="empty-msg">
                {activeTab === "offline"
                  ? "Abhi koi gaana offline save nahi hai. Gaane ke aage Download (⬇) button dabayein!"
                  : "Koi gaana nahi mila. Heart icon dabakar gaane like karein!"}
              </p>
            ) : (
              <table className="tracks-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Title</th>
                    <th>Album</th>
                    <th>Offline</th>
                    <th>Like</th>
                    <th><Clock size={16} /></th>
                  </tr>
                </thead>
                <tbody>
                  {displayedSongs.map((song, idx) => {
                    const actualIndex = songsList.findIndex((s) => s.id === song.id);
                    const isCurrent = actualIndex === currentIndex;
                    const isLiked = likedSongs.includes(song.id);
                    const isSavedOffline = savedOfflineIds.includes(song.id);
                    const isDownloading = downloadingId === song.id;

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

                        {/* NAYA OFFLINE DOWNLOAD BUTTON */}
                        <td>
                          <button
                            className="offline-btn"
                            onClick={(e) => toggleOfflineSave(e, song)}
                            disabled={isDownloading}
                            title={isSavedOffline ? "Remove from Offline" : "Save Offline in App"}
                          >
                            {isDownloading ? (
                              <Loader2 size={18} color="#1ed760" className="spin-icon" />
                            ) : isSavedOffline ? (
                              <CheckCircle2 size={18} color="#1ed760" />
                            ) : (
                              <Download size={18} color="#b3b3b3" />
                            )}
                          </button>
                        </td>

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
                        <td className="track-duration">
                          {isSavedOffline ? "Offline" : "Online"}
                        </td>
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
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                {/* Right sidebar mein bhi Offline Save button */}
                <button
                  className="offline-btn"
                  onClick={(e) => toggleOfflineSave(e, currentSong)}
                  disabled={downloadingId === currentSong.id}
                  title="Save Offline"
                >
                  {downloadingId === currentSong.id ? (
                    <Loader2 size={20} color="#1ed760" className="spin-icon" />
                  ) : savedOfflineIds.includes(currentSong.id) ? (
                    <CheckCircle2 size={20} color="#1ed760" />
                  ) : (
                    <Download size={20} color="#b3b3b3" />
                  )}
                </button>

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
