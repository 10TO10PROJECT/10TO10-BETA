import BottomNavigation from "@/components/BottomNavigation";
import MyClassList from "@/components/MyClassList";
import AppHeader from "@/components/app/AppHeader";

const MyClassesPage = () => {
  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* Header */}
      <AppHeader title="MY CLASS" />

      {/* Main Content */}
      <main className="max-w-lg mx-auto px-5 pt-6">
        <MyClassList />
      </main>

      <BottomNavigation />
    </div>
  );
};

export default MyClassesPage;
