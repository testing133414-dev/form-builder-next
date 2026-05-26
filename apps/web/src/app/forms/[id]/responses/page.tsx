import FormResponses from "../../../../pages_old/form-responses";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  return <FormResponses params={await params} />;
}
