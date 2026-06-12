import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export default function EmissionChart() {

  const data = [

    {
      month: "Jan",
      emission: 40,
    },

    {
      month: "Feb",
      emission: 35,
    },

    {
      month: "Mar",
      emission: 28,
    },

    {
      month: "Apr",
      emission: 24,
    },

    {
      month: "May",
      emission: 18,
    },

    {
      month: "Jun",
      emission: 12,
    },

  ];

  return (

    <div
      style={{
        marginTop: 30,
        padding: 25,
        borderRadius: 24,
        background:
          "rgba(15,23,42,0.85)",
      }}
    >

      <h2
        style={{
          color: "white",
        }}
      >
        Monthly Analytics
      </h2>

      <ResponsiveContainer
        width="100%"
        height={300}
      >

        <LineChart data={data}>

          <CartesianGrid
            strokeDasharray="3 3"
          />

          <XAxis
            dataKey="month"
          />

          <YAxis />

          <Tooltip />

          <Line
            type="monotone"
            dataKey="emission"
            stroke="#10b981"
            strokeWidth={4}
          />

        </LineChart>

      </ResponsiveContainer>

    </div>

  );

}