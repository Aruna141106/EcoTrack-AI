export default function Dashboard() {
  return (
    <div className="p-6 grid grid-cols-3 gap-4">
      
      <div className="bg-green-100 p-4 rounded-xl">
        🌍 CO₂ Today: 12.5 kg
      </div>

      <div className="bg-blue-100 p-4 rounded-xl">
        🚗 Travel Emission: 5.2 kg
      </div>

      <div className="bg-yellow-100 p-4 rounded-xl">
        ⚡ Electricity: 7.3 kg
      </div>

    </div>
  );
}