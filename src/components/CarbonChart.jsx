import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const data = [
  { name: "Mon", emission: 30 },
  { name: "Tue", emission: 45 },
  { name: "Wed", emission: 25 },
  { name: "Thu", emission: 60 },
  { name: "Fri", emission: 40 },
  { name: "Sat", emission: 20 },
  { name: "Sun", emission: 35 },
];

function CarbonChart() {
  return (
    <div style={{ width: "100%", height: 300, marginTop: "20px" }}>
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="emission" fill="#4ade80" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default CarbonChart;