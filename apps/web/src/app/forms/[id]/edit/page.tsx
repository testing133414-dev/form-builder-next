import FormBuilder from "../../../../pages_old/form-builder";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  return <FormBuilder params={await params} />;
}
