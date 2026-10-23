import { useState, useEffect } from 'react';
import { VoiceAssistantContainer } from './components/voice-assistant/VoiceAssistantContainer';
import { KnowledgeDashboard } from './components/admin/KnowledgeDashboard';

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname;
    }
    return '/';
  });

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
    }
  };

  if (currentPath.startsWith('/admin')) {
    return (
      <KnowledgeDashboard
        onBackToApp={() => navigate('/')}
      />
    );
  }

  return (
    <VoiceAssistantContainer
      onOpenAdminKnowledge={() => navigate('/admin/knowledge')}
    />
  );
}
