import Driver from "@/components/Driver";

export default async function DriverPage({ params }: { params: Promise<{ token: string }> }) {
  return <Driver token={(await params).token} />;
}
