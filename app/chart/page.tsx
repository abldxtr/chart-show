import Chart from "@/components/chart";
import rawData from "@/public/data.json";

type SingleSeriesPoint = [number, number | null];
type MultiSeriesPoint = [number, (number | null)[]];
type ChartData = SingleSeriesPoint | MultiSeriesPoint;

interface ChartFile {
  title: string;
  data: ChartData[];
}

const dataJson = rawData as ChartFile[];

export default function Page() {
  return (
    <main style={{ padding: "2rem" }}>
      {dataJson.map((chart, idx) => (
        <Chart key={idx} title={chart.title} data={chart.data} />
      ))}
    </main>
  );
}
