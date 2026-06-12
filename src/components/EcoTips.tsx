export default function EcoTips() {

  const tips = [

    {
      title: "Use Public Transport",
      desc: "Reduce carbon emissions by using buses or trains.",
    },

    {
      title: "Switch Off Devices",
      desc: "Save electricity by turning off unused appliances.",
    },

    {
      title: "Plant More Trees",
      desc: "Trees absorb CO₂ and improve air quality.",
    },

    {
      title: "Use Renewable Energy",
      desc: "Solar and wind energy reduce pollution.",
    },

  ];

  return (

    <div
      className="card fade-in"
      style={{
        marginTop: "25px",
      }}
    >

      <h2
        style={{
          marginBottom: "20px",
        }}
      >
        🌱 Eco Tips
      </h2>

      <div
        className="dashboard-grid"
      >

        {tips.map((tip, index) => (

          <div
            key={index}

            style={{

              padding: "18px",

              borderRadius: "16px",

              background:
                "rgba(255,255,255,0.05)",

            }}
          >

            <h3
              style={{
                marginBottom: "10px",
              }}
            >
              {tip.title}
            </h3>

            <p
              style={{
                opacity: 0.8,
              }}
            >
              {tip.desc}
            </p>

          </div>

        ))}

      </div>

    </div>

  );

}