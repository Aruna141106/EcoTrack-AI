type CalculatorProps = {

  distance: string;

  setDistance: React.Dispatch<
    React.SetStateAction<string>
  >;

  vehicle: string;

  setVehicle: React.Dispatch<
    React.SetStateAction<string>
  >;

  calculateEmission: () => void;

  result: number;

  suggestion: string;

};

export default function Calculator({

  distance,
  setDistance,
  vehicle,
  setVehicle,
  calculateEmission,
  result,
  suggestion,

}: CalculatorProps) {

  return (

    <div className="card fade-in">

      <h2
        style={{
          marginBottom: "15px",
        }}
      >
        🧮 Carbon Calculator
      </h2>

      <input
        type="number"
        placeholder="Enter distance in KM"
        value={distance}
        onChange={(e) =>
          setDistance(e.target.value)
        }
      />

      <select
        value={vehicle}
        onChange={(e) =>
          setVehicle(e.target.value)
        }
      >

        <option>Car</option>
        <option>Bus</option>
        <option>Train</option>
        <option>Bike</option>

      </select>

      <button
        onClick={calculateEmission}
        style={{
          marginTop: "15px",
        }}
      >
        Calculate
      </button>

      <h3
        style={{
          marginTop: "20px",
        }}
      >
        CO₂ Emission: {result.toFixed(2)} kg
      </h3>

      <p>{suggestion}</p>

    </div>

  );

}