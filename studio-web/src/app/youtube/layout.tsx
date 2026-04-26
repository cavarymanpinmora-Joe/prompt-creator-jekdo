import YoutubeModuleNav from '@/components/YoutubeModuleNav';

export default function YoutubeLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen px-8 py-3">
            <div className="mx-auto w-full max-w-[1600px] space-y-6">
                <YoutubeModuleNav />
                {children}
            </div>
        </div>
    );
}
