import { Sidebar } from '@/components/Sidebar';
import { GlobalHeader } from '@/components/GlobalHeader';
import { XeroReauthStrip } from '@/components/XeroReauthStrip';
import { useEngagementXeroReauth } from '@/hooks/useEngagementXeroReauth';
import { cn } from '@/lib/utils';

interface LayoutProps {
 children: React.ReactNode;
 title?: string;
 headerContent?: React.ReactNode;
 showActions?: boolean;
 showBackButton?: boolean;
 onBack?: () => void;
 hideSidebar?: boolean;
}

export function Layout({ children, title, headerContent, showActions = false, showBackButton = false, onBack, hideSidebar = false }: LayoutProps) {
 const xeroReauth = useEngagementXeroReauth();
 return (
 <div className="flex h-screen" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}portal-bg.svg)`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }}>
 {!hideSidebar && (
 <Sidebar
 pageTitle={title}
 showBackButton={showBackButton}
 onBack={onBack}
 />
 )}

 <div className="layout-content flex-1 flex flex-col overflow-hidden">
 {/* Global Header - transparent so gradient shows through */}
 <div className="header-wrapper overflow-hidden">
 <GlobalHeader title={title} headerContent={headerContent} />
 </div>

 {xeroReauth.locked && <XeroReauthStrip clientName={xeroReauth.clientName} className={cn('mb-1', !hideSidebar && 'mr-1')} />}

 {/* Content area: transparent flex row — each card floats on gradient */}
 <div className={cn('content-wrapper flex flex-1 overflow-hidden', xeroReauth.locked && 'opacity-50')} {...xeroReauth.lockedProps}>
 <div id="sidebar-secondary-portal" className="flex shrink-0 h-full" />
 <main className={`app-main flex-1 overflow-auto text-foreground rounded-xl bg-background shadow-[0_4px_24px_rgba(0,0,0,0.35)] mb-1 ${hideSidebar ? '' : 'mr-1'}`}>
 {children}
 </main>
 <div id="right-panel-portal" className="flex shrink-0 h-full pb-1" />
 </div>
 </div>
 </div>
 );
}
