import FormFill from "../../../pages_old/form-fill";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function Page({ params }: PageProps) {
  return <FormFill params={await params} />;
}
