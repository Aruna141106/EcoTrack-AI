export default function LiveStats() {

  const stats = [

    {
      title: "Air Quality",
      value: "72 AQI",
      icon: "🌫",
    },

    {
      title: "CO₂ Emission",
      value: "12.5 kg",
      icon: "🌍",
    },

    {
      title: "Noise Pollution",
      value: "58 dB",
      icon: "🔊",
    },

    {
      title: "Water Usage",
      value: "210 L",
      icon: "💧",
    },

    {
      title: "Dust Level",
      value: "31 µg/m³",
      icon: "🏭",
    },

    {
      title: "Trees Planted",
      value: "128",
      icon: "🌱",
    },

  ];

  return (

    <div
      className="dashboard-grid"
      style={{
        marginTop: "25px",
      }}
    >

      {stats.map((item, index) => (

        <div
          key={index}
          className="card fade-in"
        >

          <div
            style={{
              fontSize: "35px",
              marginBottom: "15px",
            }}
          >
            {item.icon}
          </div>

          <h3>{item.title}</h3>

          <h1
            style={{
              marginTop: "10px",
              color: "#22c55e",
            }}
          >
            {item.value}
          </h1>

        </div>

      ))}

    </div>

  );

}