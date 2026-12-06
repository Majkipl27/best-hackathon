/**
 * `pnpm demo:tick`: run the suggestions job once, now (the same body as the worker's
 * buildSuggestions), so Kuba's suggestion and the bingo invitation appear without waiting.
 */
import "dotenv/config";

import { buildSuggestionBatch } from "../lib/matching/jobs";

buildSuggestionBatch()
  .then((n) => {
    console.log(
      n > 0
        ? `Gotowe: ${n} nowa(-e) propozycja(-e). Odśwież okno Kuby.`
        : "Brak nowych propozycji (już wysłane albo nic nie pasuje). Sprawdź „Ogłoszenia” u Kuby.",
    );
    process.exit(0);
  })
  .catch((err) => {
    console.error("demo:tick nie zadziałał:", err);
    process.exit(1);
  });
