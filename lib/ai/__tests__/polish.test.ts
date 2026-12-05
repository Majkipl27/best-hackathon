import { describe, expect, it } from "vitest";

import { politeAddress } from "../polish";

describe("politeAddress", () => {
  it.each([
    ["Halina", "Pani Halino"],
    ["Jadwiga", "Pani Jadwigo"],
    ["Krystyna", "Pani Krystyno"],
    ["Maria", "Pani Mario"],
    ["Zbigniew", "Panie Zbigniewie"],
    ["Józef", "Panie Józefie"],
    ["Jan", "Panie Janie"],
    ["Stanisław", "Panie Stanisławie"],
    ["Tadeusz", "Panie Tadeuszu"],
    ["Henryk", "Panie Henryku"],
    ["Piotr", "Panie Piotrze"],
    ["Ryszard", "Panie Ryszardzie"],
    ["Robert", "Panie Robercie"],
    ["Paweł", "Panie Pawle"],
    ["Marek", "Panie Marku"],
    ["Andrzej", "Panie Andrzeju"],
    ["", null],
    ["halina", null],
  ])("%s → %s", (name, form) => {
    expect(politeAddress(name)).toBe(form);
  });
});
