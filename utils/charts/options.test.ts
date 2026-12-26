import { expect, test } from "vitest";
import { barChartOptions } from "./options.ts";

test("barChartOptions - throws when labels and data lengths differ", () => {
  expect(() =>
    barChartOptions({ name: "x", labels: ["a", "b"], data: [1], color: "#000000" }),
  ).toThrow("2 labels for 1 values");
});
