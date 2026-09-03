declare module "*.mdx" {
  import type { MDXComponents } from "mdx/types";
  import type { ReactElement } from "react";

  export const meta: {
    slug: string;
    title: string;
    track: "theory" | "songwriting";
    order: number;
    summary: string;
    topics: string[];
    prompts: string[];
  };

  export default function MDXContent(props?: {
    components?: MDXComponents;
  }): ReactElement;
}
