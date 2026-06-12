export default function Sidebar() {

  return (

    <div
      style={{
        width: "240px",
        minHeight: "100vh",
        background: "#020617",
        padding: "25px",
        borderRight:
          "1px solid rgba(255,255,255,0.1)",
      }}
    >

      <h1
        style={{
          marginBottom: "30px",
          color: "#22c55e",
        }}
      >
        🌱 EcoTrack
      </h1>

      <div className="sidebar-item">
        🏠 Dashboard
      </div>

      <div className="sidebar-item">
        📊 Analytics
      </div>

      <div className="sidebar-item">
        🧮 Calculator
      </div>

      <div className="sidebar-item">
        🔔 Notifications
      </div>

      <div className="sidebar-item">
        ⚙ Settings
      </div>

      <div className="sidebar-item">
        👤 Profile
      </div>

    </div>

  );

}