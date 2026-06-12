import { useState } from "react";

export default function App() {

  const [distance, setDistance] = useState("");
  const [vehicle, setVehicle] = useState("Car");
  const [result, setResult] = useState<number | null>(null);
  const [score, setScore] = useState(100);
  const [suggestion, setSuggestion] = useState("");
  const [notifications, setNotifications] = useState<string[]>([]);
  
  const calculateEmission = () => {

    if (!distance) return;

    const km = parseFloat(distance);

    let factor = 0;

    if (vehicle === "Car") factor = 0.21;
    if (vehicle === "Bus") factor = 0.11;
    if (vehicle === "Train") factor = 0.05;
    if (vehicle === "Bike") factor = 0.02;

    const emission = km * factor;

    setResult(emission);

    // AI Suggestion
    if (emission > 15) {
      setSuggestion("🚨 High emission → Use Bus or Train");
    } else if (emission > 8) {
      setSuggestion("⚡ Medium emission → Reduce travel distance");
    } else {
      setSuggestion("🌱 Excellent eco-friendly travel!");
    }

    // Eco Score
    const newScore = Math.max(0, 100 - emission * 2);

    setScore(newScore);
  };

  return (

    <div style={styles.container}>

      {/* HEADER */}
      <div style={styles.header}>
        🌱 EcoTrack Dashboard
      </div>

      {/* MAIN */}
      <div style={styles.main}>

        {/* CARDS */}
        <div style={styles.cards}>

          <div style={styles.card}>
            Total CO₂: 240kg
          </div>

          <div style={styles.card}>
            Travel: 80kg
          </div>

          <div style={styles.card}>
            Eco Score: {score}/100
          </div>

        </div>

        {/* CALCULATOR */}
        <div style={styles.box}>

          <h2>Carbon Calculator</h2>

          <input
            placeholder="Distance (km)"
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
            style={styles.input}
          />

          <select
            value={vehicle}
            onChange={(e) => setVehicle(e.target.value)}
            style={styles.input}
          >

            <option>Car</option>
            <option>Bus</option>
            <option>Train</option>
            <option>Bike</option>

          </select>

          <button
            onClick={calculateEmission}
            style={styles.button}
          >
            Calculate
          </button>

          {result !== null && (

            <h3>
              Emission: {result.toFixed(2)} kg CO₂
            </h3>

          )}

          {suggestion && (

            <div style={styles.suggestion}>

              <h3>AI Suggestion</h3>

              <p>{suggestion}</p>

            </div>

          )}

        </div>

      </div>

    </div>

  );
}

/* STYLES */
const styles: any = {

  container: {
    minHeight: "100vh",
    background: "#0b1220",
    color: "white",
    padding: 20,
  },

  header: {
    background: "green",
    padding: 20,
    fontSize: 24,
    borderRadius: 10,
  },

  main: {
    marginTop: 20,
  },

  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(3,1fr)",
    gap: 10,
  },

  card: {
    background: "#1f2937",
    padding: 20,
    borderRadius: 10,
  },

  box: {
    marginTop: 20,
    background: "#111827",
    padding: 20,
    borderRadius: 10,
  },

  input: {
    display: "block",
    marginTop: 10,
    padding: 10,
    width: "100%",
    borderRadius: 8,
    border: "none",
  },

  button: {
    marginTop: 10,
    padding: 10,
    background: "green",
    color: "white",
    border: "none",
    borderRadius: 8,
  },

  suggestion: {
    marginTop: 15,
    padding: 10,
    background: "#0f172a",
    borderRadius: 10,
  },

};