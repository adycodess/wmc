/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { getSiteContent, listEvents } from './lib/firestoreService';
import { CATALOG_EVENTS } from './lib/seedData';
import type { ClubEvent, PageRoute, SiteContent } from './lib/types';
import { AboutPage, ContactPage } from './pages/AboutAndContactPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuditionsPage } from './pages/AuditionsPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { DecemberEventPage } from './pages/DecemberEventPage';
import { DonatePage } from './pages/DonatePage';
import { EventsArchivePage } from './pages/EventsArchivePage';
import { HomePage } from './pages/HomePage';
import { MembersPage } from './pages/MembersPage';
import { ProfilePage } from './pages/ProfilePage';
import { WinterFestivalPage } from './pages/WinterFestivalPage';

function AppShell() {
  const [route, setRoute] = useState<PageRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('cert')) return 'certificates';
    if (params.get('event') === 'december') return 'december-event';
    return 'home';
  });
  const [events, setEvents] = useState<ClubEvent[]>(CATALOG_EVENTS);
  const [selectedEvent, setSelectedEvent] = useState<ClubEvent | null>(null);
  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);

  useEffect(() => {
    void listEvents(false).then(setEvents);
    void getSiteContent().then(setSiteContent);
  }, []);

  useEffect(() => {
    if (route === 'december-event') {
      document.title = 'December 2026 Collaboration Event — WMC × EMC | Scottish Church College';
    } else {
      document.title = 'Western Music Club — Scottish Church College';
    }
  }, [route]);

  const navigate = (nextRoute: PageRoute) => {
    setSelectedEvent(null);
    setRoute(nextRoute);
  };

  const handleOpenEvent = (evt: ClubEvent) => {
    setSelectedEvent(evt);
    setRoute('past-events');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout currentRoute={route} onNavigate={navigate}>
      {route === 'home' && (
        <HomePage
          events={events}
          siteContent={siteContent}
          onNavigate={navigate}
          onSelectEvent={handleOpenEvent}
        />
      )}
      {route === 'about' && <AboutPage onNavigate={navigate} />}
      {route === 'auditions' && <AuditionsPage onNavigate={navigate} />}
      {route === 'events' && (
        <EventsArchivePage
          mode="events"
          events={events}
          selectedEvent={selectedEvent}
          onSelectEvent={setSelectedEvent}
          onNavigate={navigate}
        />
      )}
      {route === 'december-event' && (
        <DecemberEventPage siteContent={siteContent} onNavigate={navigate} />
      )}
      {route === 'winter-festival' && <WinterFestivalPage onNavigate={navigate} />}
      {route === 'past-events' && (
        <EventsArchivePage
          mode="past-events"
          events={events}
          selectedEvent={selectedEvent}
          onSelectEvent={setSelectedEvent}
          onNavigate={navigate}
        />
      )}
      {route === 'members' && <MembersPage onNavigate={navigate} />}
      {route === 'certificates' && <CertificatesPage />}
      {route === 'donate' && <DonatePage siteContent={siteContent} />}
      {route === 'contact' && <ContactPage />}
      {route === 'profile' && <ProfilePage onNavigate={navigate} />}
      {route === 'admin' && <AdminDashboardPage />}
      <AuthModal />
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
