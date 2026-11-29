import Link from "next/link";
import { Button, EmptyState } from "@/components/ui/primitives";
import { IconCompass, IconHome } from "@/components/ui/icons";

export default function NotFound() {
  return (
    <div className="py-10">
      <EmptyState
        icon={<IconCompass size={30} />}
        title="That page isn't in the catalogue"
        description="The series, chapter or route you asked for doesn't exist here. Search the catalogue with ⌘K, or start from the shelves."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button href="/browse" variant="primary" size="sm">
              <IconCompass size={15} />
              Browse everything
            </Button>
            <Button href="/" variant="secondary" size="sm">
              <IconHome size={15} />
              Back home
            </Button>
          </div>
        }
      />
      <p className="mt-6 text-center text-[12.5px] text-subtle">
        Looking for a specific series?{" "}
        <Link href="/browse" className="text-accent-hover hover:underline">
          The browse page
        </Link>{" "}
        also matches Korean alt titles and author names.
      </p>
    </div>
  );
}
