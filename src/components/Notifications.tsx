export default function Notifications() {

  const notifications = [

    "🌱 Eco score improved by 8%",

    "⚡ Weekly sustainability report generated",

    "🌍 Air quality is healthy today",

    "🚗 Reduced car usage this week",

  ];

  return (

    <div
      style={{
        marginTop: 30,
        padding: 25,
        borderRadius: 24,
        background:
          "rgba(15,23,42,0.85)",
        color: "white",
      }}
    >

      <h2>
        🔔 Notifications
      </h2>

      {notifications.map(
        (
          item,
          index
        ) => (

          <div
            key={index}
            style={{
              marginTop: 15,
              padding: 16,
              borderRadius: 14,
              background:
                "rgba(16,185,129,0.12)",
            }}
          >

            {item}

          </div>

        )
      )}

    </div>

  );

}