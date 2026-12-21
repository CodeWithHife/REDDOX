import type { Metadata } from "next";
import ChurchManagerLanding from "./components/ChurchManagerLanding";

export const metadata: Metadata = {
  title: "REDDOX – Church Operations, Reimagined",
  description:
    "Bring member care, Sunday attendance, live usher headcounts, tithes and offerings, and ministry teams together in one calm church workspace.",
};

export default function Home() {
  return <ChurchManagerLanding />;
}