import { GridView } from "@/modules/ui/GridView";
import { UploadButton } from "@/modules/ingestion/UploadButton";
import { FeedView } from "@/modules/feed/FeedView";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50/30 p-8 pb-20 sm:p-20 font-[family-name:var(--app-font)]">
      <header className="max-w-7xl mx-auto mb-12 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">DocVerse</h1>
          <p className="text-gray-500 mt-2">The Knowledge Social Network</p>
        </div>
        <div className="w-8 h-8 rounded-full bg-indigo-600" title="User Profile Placeholder"></div>
      </header>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Main Content Area */}
        <div className="lg:col-span-2 flex flex-col gap-12">
          <section>
            <UploadButton />
          </section>

          <section>
            <GridView />
          </section>
        </div>

        {/* Sidebar / Feed */}
        <div className="lg:col-span-1">
          <FeedView />
        </div>
      </div>
    </main>
  );
}
