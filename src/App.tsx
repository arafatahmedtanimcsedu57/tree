import "./App.css";
import OrganizationOrgChart from "./Tree";

function App() {
  return (
    <div className="min-h-screen w-full flex flex-col justify-center bg-gray-100">
      <div className="w-full max-w-full p-4">
        <OrganizationOrgChart />
      </div>
    </div>
  );
}

export default App;
