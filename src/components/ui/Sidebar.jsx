import { Leaf, Home, BarChart2, Settings } from "lucide-react";

export default function Sidebar() {
  return (
    <div style={styles.sidebar}>
      <h2 style={{ color: "green" }}>🌱 EcoTrack</h2>

      <div style={styles.menu}>
        <div style={styles.item}><Home size={18}/> Dashboard</div>
        <div style={styles.item}><BarChart2 size={18}/> Analytics</div>
        <div style={styles.item}><Leaf size={18}/> Emissions</div>
        <div style={styles.item}><Settings size={18}/> Settings</div>
      </div>
    </div>
  );
}

const styles = {
  sidebar: {
    width: "220px",
    height: "100vh",
    background: "#0f172a",
    color: "white",
    padding: "20px",
    position: "fixed"
  },
  menu: {
    marginTop: "30px",
    display: "flex",
    flexDirection: "column",
    gap: "15px"
  },
  item: {
    display: "flex",
    gap: "10px",
    alignItems: "center",
    cursor: "pointer"
  }
};