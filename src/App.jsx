import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PrevisEngine } from './engine/PrevisEngine.js';
import ViewportOverlays from './components/ViewportOverlays.jsx';
import TopBar from './components/TopBar.jsx';
import LeftDock from './components/LeftDock.jsx';
import RightDock from './components/RightDock.jsx';
import BottomBar from './components/BottomBar.jsx';
import GalleryModal from './components/GalleryModal.jsx';
import LightboxModal from './components/LightboxModal.jsx';
import ToastContainer from './components/ToastContainer.jsx';

export default function App() {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const engineRef = useRef(null);
  const toastIdRef = useRef(1);
  const modalStateRef = useRef({ galleryOpen: false, lightboxSrc: null });

  const [snap, setSnap] = useState(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [flashing, setFlashing] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    modalStateRef.current = { galleryOpen, lightboxSrc };
  }, [galleryOpen, lightboxSrc]);

  const showToast = useCallback((msg, tone = '') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, msg, tone, leaving: false }]);
    setTimeout(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 260);
    }, 2400);
  }, []);

  const triggerFlash = useCallback(() => {
    setFlashing(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFlashing(false));
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const engine = new PrevisEngine(canvas, {
      onToast: showToast,
      onFlash: triggerFlash,
      onEscape: () => {
        if (modalStateRef.current.lightboxSrc) {
          setLightboxSrc(null);
          return true;
        }
        if (modalStateRef.current.galleryOpen) {
          setGalleryOpen(false);
          return true;
        }
        return false;
      },
    });

    engineRef.current = engine;
    const unsubscribe = engine.subscribe((nextSnap) => setSnap(nextSnap));

    return () => {
      unsubscribe();
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast, triggerFlash]);

  const handleSave = () => engineRef.current?.saveProjectFile();
  const handleTriggerLoad = () => fileInputRef.current?.click();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        engineRef.current?.loadProjectData(parsed);
        showToast(`Loaded project "${file.name}"!`, 'green');
      } catch (err) {
        showToast(`Failed to load project: ${err.message}`, 'red');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const engine = engineRef.current;

  return (
    <>
      <canvas ref={canvasRef} id="viewport" />

      {snap && (
        <>
          <ViewportOverlays
            frameGuide={snap.frameGuide}
            showThirds={snap.showThirds}
            isPointerLocked={snap.isPointerLocked}
            flashing={flashing}
          />

          <div className={`hud ${snap.hudHidden ? 'hidden-ui' : ''}`} id="hud">
            <TopBar
              isPointerLocked={snap.isPointerLocked}
              isCamMan={snap.activeCameraId === 'cameraman'}
              shotCount={snap.screenshots.length}
              onWalkFPS={() => engine?.enterFPSMode()}
              onDropCam={() => engine?.dropStationaryCamera()}
              onSnapShot={() => engine?.captureScreenshot()}
              onOpenGallery={() => setGalleryOpen(true)}
              onSave={handleSave}
              onTriggerLoad={handleTriggerLoad}
              onToggleHUD={() => engine?.toggleHUD()}
            />

            <LeftDock
              snap={snap}
              engine={engine}
              onSave={handleSave}
              onTriggerLoad={handleTriggerLoad}
            />

            <RightDock snap={snap} engine={engine} />

            <BottomBar snap={snap} />
          </div>

          <GalleryModal
            open={galleryOpen}
            screenshots={snap.screenshots}
            autoDownload={snap.autoDownload}
            onToggleAutoDownload={(val) => engine?.setSceneOption('autoDownload', val)}
            onDownloadAll={() => engine?.downloadAllScreenshots()}
            onClear={() => engine?.clearScreenshots()}
            onDelete={(id) => engine?.deleteScreenshot(id)}
            onPreview={(url) => setLightboxSrc(url)}
            onClose={() => setGalleryOpen(false)}
          />
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <ToastContainer toasts={toasts} />
      <LightboxModal src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </>
  );
}
