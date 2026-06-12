type Props = {

  score: number;

  result: number;

};

export default function DashboardCards({

  score,
  result,

}: Props) {

  return (

    <div
      className="dashboard-grid"
      style={{
        marginBottom: "25px",
      }}
    >

      <div className="card fade-in">

        <h2>🌍 Eco Score</h2>

        <h1>{score}</h1>

      </div>

      <div className="card fade-in">

        <h2>⚡ CO₂ Emission</h2>

        <h1>{result.toFixed(2)} kg</h1>

      </div>

      <div className="card fade-in">

        <h2>🌱 Trees Saved</h2>

        <h1>
          {Math.max(
            0,
            Math.round(100 - result)
          )}
        </h1>

      </div>

    </div>

  );

}