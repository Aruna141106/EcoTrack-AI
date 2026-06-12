export default function Header({ darkMode, setDarkMode, time }: any) {
  return (
    <div style={{ padding: 15, display: "flex", justifyContent: "space-between" }}>
      <h2>🌱 EcoTrack</h2>

      <div>
        <span style={{ marginRight: 15 }}>{time}</span>

        <button onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? "Light" : "Dark"}
        </button>
      </div>
    </div>
  );
}