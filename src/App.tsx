import { useState } from 'react';
import { ArchitectureReference } from './components/ArchitectureReference';
import { AvatarDesktopView } from './components/AvatarDesktopView';
import { DistroTerminalExplorer } from './components/DistroTerminalExplorer';
import { EditableLayerStudio } from './components/EditableLayerStudio';
import { AppSection, HeaderNav } from './components/HeaderNav';
import { StackSimulator } from './components/StackSimulator';
import { DesktopEnvironmentId, DisplayProtocol, DistroStackEntry } from './data/linuxStackData';

const FURTHER_READING = [
  {
    title: 'Debian — Wayland architecture',
    url: 'https://wiki.debian.org/Wayland',
  },
  {
    title: 'ArchWiki — Wayland',
    url: 'https://wiki.archlinux.org/index.php/wayland',
  },
  {
    title: 'Ubuntu — Desktop components',
    url: 'https://wiki.ubuntu.com/Ubuntu_Desktop_components',
  },
  {
    title: 'Debian — Desktop environments',
    url: 'https://wiki.debian.org/DesktopEnvironment',
  },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('avatar-os');
  const [selectedDesktopId, setSelectedDesktopId] = useState<DesktopEnvironmentId>('kde');
  const [selectedProtocol, setSelectedProtocol] = useState<DisplayProtocol>('wayland');

  const handleLoadDistroInSimulator = (distro: DistroStackEntry) => {
    setSelectedDesktopId(distro.desktopId);
    setSelectedProtocol(distro.protocolCategory === 'x11' ? 'x11' : 'wayland');
    setActiveSection('simulator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <HeaderNav activeSection={activeSection} onSelectSection={setActiveSection} />

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav
          aria-label="Mobile section navigation"
          className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 md:hidden"
        >
          {(
            [
              { id: 'avatar-os', label: '3D Avatar OS' },
              { id: 'simulator', label: 'Stack Simulator' },
              { id: 'architecture', label: 'Wayland vs X11' },
              { id: 'distros', label: 'Distros & Shell' },
              { id: 'studio', label: 'Layer Studio' },
            ] as const
          ).map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  item.id === 'avatar-os' ? 'col-span-2' : ''
                } ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {activeSection === 'avatar-os' && (
          <AvatarDesktopView
            selectedDesktopId={selectedDesktopId}
            onChangeDesktopId={setSelectedDesktopId}
            selectedProtocol={selectedProtocol}
            onChangeProtocol={setSelectedProtocol}
            onOpenStackSimulator={() => setActiveSection('simulator')}
          />
        )}

        {activeSection === 'simulator' && (
          <StackSimulator
            selectedDesktopId={selectedDesktopId}
            onChangeDesktopId={setSelectedDesktopId}
            selectedProtocol={selectedProtocol}
            onChangeProtocol={setSelectedProtocol}
            onOpenLayerStudio={() => setActiveSection('studio')}
          />
        )}

        {activeSection === 'architecture' && <ArchitectureReference />}

        {activeSection === 'distros' && (
          <DistroTerminalExplorer onLoadInSimulator={handleLoadDistroInSimulator} />
        )}

        {activeSection === 'studio' && <EditableLayerStudio />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p className="text-xs text-slate-500">
            Linux Desktop Stack Explorer · Architectural reference &amp; interactive layer studio
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
            {FURTHER_READING.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="hover:text-slate-900 hover:underline underline-offset-4"
              >
                {link.title}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
