import { useState } from "react";

import {
  FaCar,
  FaBus,
  FaTrain,
  FaPlane,
  FaBolt,
  FaFire,
  FaGasPump,
} from "react-icons/fa";

export default function AdvancedCalculator() {

  const [car, setCar] =
    useState("");

  const [bus, setBus] =
    useState("");

  const [train, setTrain] =
    useState("");

  const [flight, setFlight] =
    useState("");

  const [electricity, setElectricity] =
    useState("");

  const [gas, setGas] =
    useState("");

  const [lpg, setLpg] =
    useState("");

  const [result, setResult] =
    useState<number | null>(null);

  const calculateFootprint = () => {

    const total =

      Number(car) * 0.21 +

      Number(bus) * 0.11 +

      Number(train) * 0.05 +

      Number(flight) * 0.18 +

      Number(electricity) * 0.5 +

      Number(gas) * 2 +

      Number(lpg) * 1.5;

    setResult(total);

  };

  return (

    <div style={styles.wrapper}>

      {/* TOP */}

      <div style={styles.top}>

        <div style={styles.badge}>
          Calculator
        </div>

        <h1 style={styles.heading}>
          Calculate Your Daily Emissions
        </h1>

      </div>

      {/* GRID */}

      <div style={styles.grid}>

        {/* LEFT */}

        <div style={styles.card}>

          <h2 style={styles.title}>
            Daily Activity Input
          </h2>

          <div style={styles.row}>

            <InputBox
              icon={<FaCar />}
              label="Car Travel"
              unit="km"
              value={car}
              setValue={setCar}
            />

            <InputBox
              icon={<FaBus />}
              label="Bus Travel"
              unit="km"
              value={bus}
              setValue={setBus}
            />

          </div>

          <div style={styles.row}>

            <InputBox
              icon={<FaTrain />}
              label="Train Travel"
              unit="km"
              value={train}
              setValue={setTrain}
            />

            <InputBox
              icon={<FaPlane />}
              label="Flight Distance"
              unit="km"
              value={flight}
              setValue={setFlight}
            />

          </div>

          <div style={styles.row}>

            <InputBox
              icon={<FaBolt />}
              label="Electricity"
              unit="kWh"
              value={electricity}
              setValue={setElectricity}
            />

            <InputBox
              icon={<FaFire />}
              label="Natural Gas"
              unit="m³"
              value={gas}
              setValue={setGas}
            />

          </div>

          <div style={styles.row}>

            <InputBox
              icon={<FaGasPump />}
              label="LPG"
              unit="litres"
              value={lpg}
              setValue={setLpg}
            />

          </div>

          {/* BUTTON */}

          <button
            onClick={
              calculateFootprint
            }
            style={styles.button}
          >

            Calculate My Footprint 🌍

          </button>

        </div>

        {/* RIGHT */}

        <div style={styles.resultCard}>

          {result === null ? (

            <div style={styles.empty}>

              <img
                src="https://cdn-icons-png.flaticon.com/512/2920/2920244.png"
                style={{
                  width: 170,
                  opacity: 0.7,
                }}
              />

              <p style={styles.text}>

                Fill in your activities
                and click

                <strong>
                  {" "}
                  "Calculate My Footprint"
                </strong>

                {" "}to see results.

              </p>

            </div>

          ) : (

            <div style={styles.resultBox}>

              <h2>
                Your Carbon Footprint
              </h2>

              <h1 style={styles.result}>
                {result.toFixed(2)}
                {" "}kg CO₂
              </h1>

              <p style={styles.sub}>

                Estimated daily carbon
                emission based on your
                activities.

              </p>

            </div>

          )}

        </div>

      </div>

    </div>

  );

}

/* INPUT BOX */

function InputBox({
  icon,
  label,
  unit,
  value,
  setValue,
}: any) {

  return (

    <div style={styles.inputGroup}>

      <div style={styles.label}>

        {icon}

        {label}

      </div>

      <div style={styles.inputWrapper}>

        <input
          type="number"
          value={value}
          onChange={(e) =>
            setValue(e.target.value)
          }
          placeholder="0"
          style={styles.input}
        />

        <span style={styles.unit}>
          {unit}
        </span>

      </div>

    </div>

  );

}

/* STYLES */

const styles: any = {

  wrapper: {

    padding: 40,

    background:
      "#f5f7f7",

    minHeight: "100vh",

    fontFamily:
      "Arial, sans-serif",

  },

  top: {

    textAlign: "center",

    marginBottom: 40,

  },

  badge: {

    display: "inline-block",

    background:
      "#1f7a5a",

    color: "white",

    padding:
      "8px 18px",

    borderRadius: 30,

    fontSize: 14,

    fontWeight: "bold",

    marginBottom: 20,

  },

  heading: {

    fontSize: 52,

    fontWeight: "800",

    color: "#0f172a",

  },

  grid: {

    display: "grid",

    gridTemplateColumns:
      "1fr 1fr",

    gap: 30,

  },

  card: {

    background: "white",

    borderRadius: 25,

    padding: 30,

    border:
      "1px solid #dbe4df",

  },

  title: {

    fontSize: 34,

    marginBottom: 25,

    color: "#1f2937",

  },

  row: {

    display: "flex",

    gap: 20,

    marginBottom: 25,

  },

  inputGroup: {

    flex: 1,

  },

  label: {

    display: "flex",

    alignItems: "center",

    gap: 10,

    marginBottom: 10,

    fontSize: 20,

    color: "#1f7a5a",

  },

  inputWrapper: {

    position: "relative",

  },

  input: {

    width: "100%",

    padding: "20px 70px 20px 18px",

    borderRadius: 18,

    border:
      "1px solid #d5dfd9",

    fontSize: 22,

    outline: "none",

    background:
      "#f7faf8",

  },

  unit: {

    position: "absolute",

    right: 18,

    top: "50%",

    transform:
      "translateY(-50%)",

    color: "#64748b",

    fontSize: 18,

  },

  button: {

    width: "100%",

    marginTop: 20,

    padding: 22,

    borderRadius: 20,

    border: "none",

    background:
      "linear-gradient(to right,#1f7a5a,#2f9b76)",

    color: "white",

    fontSize: 24,

    fontWeight: "700",

    cursor: "pointer",

  },

  resultCard: {

    background: "white",

    borderRadius: 25,

    padding: 30,

    border:
      "1px solid #dbe4df",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    minHeight: 650,

  },

  empty: {

    textAlign: "center",

  },

  text: {

    marginTop: 30,

    fontSize: 24,

    color: "#64748b",

    lineHeight: 1.7,

  },

  resultBox: {

    textAlign: "center",

  },

  result: {

    fontSize: 60,

    color: "#1f7a5a",

    marginTop: 25,

  },

  sub: {

    marginTop: 20,

    color: "#64748b",

    fontSize: 22,

    lineHeight: 1.6,

  },

};