import FormAnalytics from "../../../../pages_old/form-analytics";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  return <FormAnalytics params={await params} />;
}
