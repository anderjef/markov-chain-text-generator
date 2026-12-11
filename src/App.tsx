import { useRef, useState } from "react";
import "./App.css";
import GeneratedText from "./GeneratedText";
import fastHash from "./hash";
import textContent from './assets/sample-text.txt?raw';

// TODO: User-configurable.
const MIN_LISTED_NGRAMS = 10;
// TODO: User-configurable.
const RESPONSE_VISUALIZER_VALUE_LENGTH_DEFAULT_CAP = 30;

interface NextValueOption {
  key: string,
  nextValue: string,
  occurrencesPercent: number,
}

function App() {
  // The expected mean, median, and mode output length.
  const [expectedAverageOutputLength, setExpectedAverageOutputLength] = useState<null | number>(null);
  const [generatedOrder, setGeneratedOrder] = useState<null | number>(null);
  // TODO: Save to local storage.
  // TODO: Improve hardcoded default text, particularly by using English.
  const [inputText, setInputText] = useState(textContent);
  const [inputTextHash, setInputTextHash] = useState(fastHash(inputText));
  const [newlinesAreEnd, setNewlinesAreEnd] = useState(false);
  const [nextValueOptions, setNextValueOptions] = useState<NextValueOption[]>([]);
  // TODO: Consider caching the ngrams data structures corresponding to the first x ngram lengths.
  const [ngrams, setNgrams] = useState<Record<string, Record<string, number[]>>>({});
  const [ngramByOccurrencesPercent, setNgramByOccurrencesPercent] = useState<[string, number][]>([]);
  const [ngramsElapsedMilliseconds, setNgramsElapsedMilliseconds] = useState<null | number>(null);
  const [ngramsInputTextHash, setNgramsInputTextHash] = useState<null | number>(null);
  // Ngrams size is estimated just to get a rough sense of the required memory impact.
  const [ngramsSizeEstimate, setNgramsSizeEstimate] = useState(0);
  // TODO: Allow for fill-in-the-blank behavior (with user specifying the placeholder "blank" character(s) to replace/fill) when next-value length is greater than 1.
  const [nextValueLength, setNextValueLength] = useState(1);
  const [order, setOrder] = useState(4);
  const [outputLengthCap, setOutputLengthCap] = useState(256);
  const [outputs, setOutputs] = useState<GeneratedText[]>([]);
  const [startRandom, setStartRandom] = useState(false);
  // TODO: Guarantee uniqueness.
  const lastInputTextHashRef = useRef<null | number>(null);
  const lastNewlinesAreEndRef = useRef<null | boolean>(null);
  const lastNextValueLengthRef = useRef<null | number>(null);
  const lastOrderRef = useRef<null | number>(null);
  const lastOutputLengthCapRef = useRef<null | number>(null);
  const lastStartRandomRef = useRef<null | boolean>(null);
  // The array component is basically used as a Record<boolean, number>.

  const clearGeneratedTexts = () => {
    setOutputs([]);
  }

  const generateNgrams = (e: React.SubmitEvent<HTMLFormElement>) => {
    // Prevent page refresh.
    e.preventDefault();
    const start = performance.now();

    // Cache settings order to prevent changes during generation.
    // TODO: Fully guard against concurrent generations.
    const inputTextTemp = inputText;
    const newlinesAreEndTemp = newlinesAreEnd;
    const nextValueLengthTemp = nextValueLength;
    let ngramsTemp = ngrams;
    const orderTemp = order;
    const outputLengthCapTemp = outputLengthCap;
    let startRandomTemp = startRandom;
    const inputTextHashTemp = fastHash(inputTextTemp);
    if (newlinesAreEndTemp === lastNewlinesAreEndRef.current && nextValueLengthTemp === lastNextValueLengthRef.current && orderTemp === lastOrderRef.current && outputLengthCapTemp === lastOutputLengthCapRef.current && startRandomTemp === lastStartRandomRef.current && inputTextHashTemp === lastInputTextHashRef.current) {
      return;
    }
    startRandomTemp ??= false;
    lastInputTextHashRef.current = inputTextHashTemp;
    lastNewlinesAreEndRef.current = newlinesAreEndTemp;
    lastNextValueLengthRef.current = nextValueLengthTemp;
    lastOrderRef.current = orderTemp;
    lastOutputLengthCapRef.current = outputLengthCapTemp;
    lastStartRandomRef.current = startRandomTemp;

    // TODO: Start generating ngrams object (at least to some capped storage size) while waiting for form submission.
    // TODO: Indicate ngrams-generation progress.
    ngramsTemp = {};
    const ngramsByOccurrencesMap: Record<string, number> = {};
    let sumOccurrencesWithNextValueContainingEndOfText = 0;
    let sumOccurrencesWithoutNextValueContainingEndOfText = 0;
    let ngramsSizeEstimateTemp = 0;
    for (const inputTextComponent of (newlinesAreEndTemp ? inputTextTemp.split('\n') : [inputTextTemp])) {
      for (let i = 0; i < inputTextComponent.length - orderTemp + 1; i++) {
        const ngram = inputTextComponent.substring(i, i + orderTemp);
        if (!ngramsTemp[ngram]) {
          ngramsTemp[ngram] = {};
          ngramsByOccurrencesMap[ngram] = 0;
          // Estimated two bytes per character.
          ngramsSizeEstimateTemp += ngram.length * 2;
        }
        ngramsByOccurrencesMap[ngram]++;
        const nextValue = inputTextComponent.substring(i + orderTemp, i + orderTemp + nextValueLengthTemp);
        if (!ngramsTemp[ngram][nextValue]) {
          ngramsTemp[ngram][nextValue] = [];
          // Estimated two bytes per character.
          ngramsSizeEstimateTemp += nextValue.length * 2;
        }
        const nextValueContainsEndOfText = i + orderTemp + 1 > inputTextComponent.length;
        const indexForNextValueContainsEndOfText = nextValueContainsEndOfText ? 1 : 0;
        if (!ngramsTemp[ngram][nextValue][indexForNextValueContainsEndOfText]) {
          ngramsTemp[ngram][nextValue][indexForNextValueContainsEndOfText] = 0;
          // Estimated eight bytes per number.
          ngramsSizeEstimateTemp += 8;
        }
        ngramsTemp[ngram][nextValue][indexForNextValueContainsEndOfText]++;
        if (nextValueContainsEndOfText) {
          sumOccurrencesWithNextValueContainingEndOfText++;
        }
        else {
          sumOccurrencesWithoutNextValueContainingEndOfText++;
        }
      }
    }
    const sumNgramOccurrences = Object.values(ngramsByOccurrencesMap).reduce((accumulator, occurrences) => accumulator + occurrences);
    const ngramsByOccurrencesSorted = Object.entries(ngramsByOccurrencesMap)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    console.log(ngramsTemp);
    setNgramsElapsedMilliseconds(performance.now() - start);
    setExpectedAverageOutputLength(orderTemp + nextValueLengthTemp * (Math.log(0.5) / Math.log(sumOccurrencesWithoutNextValueContainingEndOfText / (sumOccurrencesWithoutNextValueContainingEndOfText + sumOccurrencesWithNextValueContainingEndOfText))));
    setGeneratedOrder(orderTemp);
    setNgrams(ngramsTemp);
    setNgramByOccurrencesPercent(ngramsByOccurrencesSorted
      .slice(0, Math.max(MIN_LISTED_NGRAMS, MIN_LISTED_NGRAMS > ngramsByOccurrencesSorted.length ? ngramsByOccurrencesSorted.length : ngramsByOccurrencesSorted.findLastIndex(ngramAndOccurrences => ngramAndOccurrences[1] === ngramsByOccurrencesSorted[MIN_LISTED_NGRAMS - 1][1])))
      .map((ngramAndOccurrences) => [ngramAndOccurrences[0], ngramAndOccurrences[1] / sumNgramOccurrences * 100]));
    setNgramsInputTextHash(inputTextHashTemp);
    setNgramsSizeEstimate(ngramsSizeEstimateTemp);
  }

  const generateText = (e: React.SubmitEvent<HTMLFormElement>) => {
    // Prevent page refresh.
    e.preventDefault();
    const start = performance.now();

    // Cache settings order to prevent changes during generation.
    // TODO: Fully guard against concurrent generations.
    const inputTextTemp = inputText;
    const newlinesAreEndTemp = newlinesAreEnd;
    const nextValueLengthTemp = nextValueLength;
    const ngramsTemp = ngrams;
    const orderTemp = order;
    const outputLengthCapTemp = outputLengthCap;
    const startRandomTemp = startRandom ?? false;
    const inputTextHash = fastHash(inputTextTemp);

    // TODO: Regularly update output generated text to UI during generation to indicate progress.
    const startIndex = startRandomTemp ? Math.floor(Math.random() * inputTextTemp.length - orderTemp + 1) : 0;
    let generatedText = inputTextTemp.substring(startIndex, startIndex + orderTemp);
    let generationEnd = null;
    while (generatedText.length < outputLengthCapTemp - nextValueLengthTemp + (nextValueLengthTemp > 0 ? 1 : 0)) {
      const ngram = generatedText.substring(generatedText.length - orderTemp);
      const nextValues = ngramsTemp[ngram];
      let sumOccurrences = 0;
      for (const nextValueContainsEndOfTextOccurrences of Object.values(nextValues)) {
        sumOccurrences += nextValueContainsEndOfTextOccurrences.reduce((total: number, occurrences: number) => total + occurrences, 0);
      }
      // TODO: Seeded psuedo-random--number generation.
      const occurrencesThreshold = Math.random() * sumOccurrences;
      // TODO: Binary search through the sum of number of occurrences to use.
      sumOccurrences = 0;
      generationEnd = null;
      for (const [nextValue, nextValueContainsEndOfTextOccurrences] of Object.entries(nextValues)) {
        if (nextValueContainsEndOfTextOccurrences.length > 2) {
          throw new Error("Unexpected error: Whether end of text follows is not binary.");
        }
        let found = false;
        for (let i = 0; i < nextValueContainsEndOfTextOccurrences.length; i++) {
          if (nextValueContainsEndOfTextOccurrences[i] === undefined) {
            continue;
          }
          sumOccurrences += nextValueContainsEndOfTextOccurrences[i];
          if (sumOccurrences > occurrencesThreshold) {
            found = true;
            generatedText += nextValue;
            generationEnd = i === 1;
            break;
          }
        }
        if (found) {
          break;
        }
      }
      if (generationEnd === null) {
        throw new Error("Unexpected error: Did not find a next value to append.");
      }
      if (generationEnd) {
        break;
      }
    }
    setOutputs((previousOutputs) => [...previousOutputs, new GeneratedText(performance.now() - start, generationEnd!, inputTextHash, newlinesAreEndTemp, nextValueLengthTemp, orderTemp, outputLengthCapTemp, startRandomTemp, generatedText)]);
  }

  const listNextValues = (input: string) => {
    // Cache settings order to prevent changes during generation.
    // TODO: Fully guard against concurrent generations.
    const ngramsTemp = ngrams;
    const orderTemp = order;

    if (input.length < orderTemp) {
      setNextValueOptions([]);
      return;
    }
    const nextValuesTemp = ngramsTemp[input.substring(input.length - orderTemp)];
    if (nextValuesTemp === undefined) {
      setNextValueOptions([]);
      return;
    }
    let sumOccurrences = 0;
    for (const nextValueContainsEndOfTextOccurrences of Object.values(nextValuesTemp)) {
      if (nextValueContainsEndOfTextOccurrences.length > 2) {
        throw new Error("Unexpected error: Whether end of text follows is not binary.");
      }
      for (let i = 0; i < nextValueContainsEndOfTextOccurrences.length; i++) {
        if (nextValueContainsEndOfTextOccurrences[i] === undefined) {
          continue;
        }
        sumOccurrences += nextValueContainsEndOfTextOccurrences[i];
      }
    }

    const nextValueOptionsTemp = Object.entries(nextValuesTemp)
      .flatMap(([nextValue, nextValueContainsEndOfTextOccurrences]) =>
        nextValueContainsEndOfTextOccurrences.map((occurrences, index): NextValueOption => {
          let nextValueNext: null | string = null;
          let nextValueTotal = nextValue;
          let occurrencesNext = occurrences;
          let sumOccurrencesNext = sumOccurrences;
          for (let i = 0; i < Math.max(RESPONSE_VISUALIZER_VALUE_LENGTH_DEFAULT_CAP, nextValue.length) && occurrencesNext === sumOccurrencesNext; i++) {
            console.assert((i === 0) === (nextValueNext === null));
            if (nextValueNext !== null) {
              nextValueTotal += nextValueNext;
            }
            nextValueNext = null;
            const nextValuesTemp = ngramsTemp[nextValueTotal.length < orderTemp ? input.substring(input.length - orderTemp + nextValueTotal.length) + nextValueTotal : nextValueTotal.substring(nextValueTotal.length - orderTemp)];
            let foundMultiple = false;
            sumOccurrencesNext = 0;
            let generationEnd = null;
            for (const [nextValueNextTemp, nextValueContainsEndOfTextOccurrences] of Object.entries(nextValuesTemp)) {
              if (nextValueContainsEndOfTextOccurrences.length > 2) {
                throw new Error("Unexpected error: Whether end of text follows is not binary.");
              }
              for (let j = 0; j < nextValueContainsEndOfTextOccurrences.length; j++) {
                if (nextValueContainsEndOfTextOccurrences[j] === undefined) {
                  continue;
                }
                if (sumOccurrencesNext === 0) {
                  occurrencesNext = nextValueContainsEndOfTextOccurrences[j];
                }
                else {
                  foundMultiple = true;
                  break;
                }
                sumOccurrencesNext += nextValueContainsEndOfTextOccurrences[j];
                if (sumOccurrencesNext !== 0) {
                  nextValueNext = nextValueNextTemp;
                  generationEnd = j === 1;
                }
              }
              if (foundMultiple) {
                break;
              }
            }
            if (generationEnd === null) {
              throw new Error("Unexpected error: Did not find any next values.");
            }
            if (foundMultiple || generationEnd) {
              break;
            }
          }
          return {
            key: `${nextValue}-${index}`,
            nextValue: nextValueTotal,
            occurrencesPercent: occurrences / sumOccurrences * 100,
          };
        })
      ).sort((a, b) => b.occurrencesPercent - a.occurrencesPercent || a.nextValue.localeCompare(b.nextValue));
    setNextValueOptions(nextValueOptionsTemp);
  }

  return (
    <>
      <h1>Markov-Chain Text Generator</h1>

      <form aria-labelledby="build-generator-heading" onSubmit={generateNgrams} style={{ display: "grid", gridTemplateColumns: "max-content 1fr", marginBottom: "1rem" }}>
        <h2 id="build-generator-heading">Build generator</h2>
        {/* TODO: Support file uploading and/or webpage text scraping. */}
        <label htmlFor="input-text" style={{ gridColumn: "1 / -1" }}>Input text:</label>
        {/* A fifth of the view height is allotted to each of the input text box, the first blend-mode input text box (whether shown or not), the other input form fields, the response visualizer and the list of most common ngrams, and the tabulated output. */}
        <textarea id="input-text" onChange={(e) => { setInputTextHash(fastHash(e.target.value)); setInputText(e.target.value); }} style={{ boxSizing: "border-box", gridColumn: "1 / -1", height: "20vh", overflowY: "auto", width: "100%" }} value={inputText} />
        <div style={{ display: "grid", gridColumn: "1 / -1", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          {/* Estimated two bytes per character. */}
          <p style={{ gridColumn: "1", textAlign: "left" }}>Input-text ID: <output htmlFor="input-text">{inputTextHash}</output></p>
          <p style={{ gridColumn: "2", textAlign: "right" }}>Input-text length underestimate: <output htmlFor="input-text">{inputText.length * 2}</output> bytes</p>
        </div>
        <label htmlFor="order" style={{ gridColumn: "1" }}>Order:</label>
        <input id="order" inputMode="numeric" min="1" onChange={(e) => setOrder(Math.floor(Number(e.target.value)))} style={{ gridColumn: "2" }} type="number" value={order} />
        <label htmlFor="next-value-length" style={{ gridColumn: "1" }}>Next-value length:</label>
        {/* A next-value length exceeding the output length cap is technically allowed, but effectively pointless.
        Even a next-value length exceeding the output length cap minus the order is largely pointless as only sequences of order length will be generated. */}
        <input id="next-value-length" inputMode="numeric" max={outputLengthCap} min="1" onChange={(e) => setNextValueLength(Math.floor(Number(e.target.value)) > outputLengthCap ? outputLengthCap : Math.floor(Number(e.target.value)))} style={{ gridColumn: "2" }} type="number" value={nextValueLength} />
        <div style={{ gridColumn: "1 / -1", textAlign: "left" }}>
          <input id="newlines-are-end" onChange={() => setNewlinesAreEnd(previousNewlinesAreEnd => !previousNewlinesAreEnd)} type="checkbox" />
          <label htmlFor="newlines-are-end">Treat line endings as end of generation</label>
        </div>
        <button style={{ gridColumn: "1 / -1" }} type="submit">Generate {order}-grams</button>
      </form>

      <h2>Explore outputs</h2>
      <p>Input-text ID: <output htmlFor="input-text">{ngramsInputTextHash}</output></p>
      <p>{generatedOrder === null ? "N" : `${generatedOrder}-`}grams size underestimate: <output htmlFor="input-text order next-value-length newlines-are-end">{ngramsSizeEstimate}</output> bytes</p>
      <p>{generatedOrder === null ? "N" : `${generatedOrder}-`}grams generation time: <output htmlFor="input-text order next-value-length newlines-are-end">{ngramsElapsedMilliseconds === null ? "-" : ngramsElapsedMilliseconds?.toFixed(3)}</output> milliseconds</p>

      {/* A fifth of the view height is allotted to each of the input text box, the first blend-mode input text box (whether shown or not), the other input form fields, the response visualizer and the list of most common ngrams, and the tabulated output. */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gridTemplateRows: "minmax(0, 1fr)", height: "20vh", width: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", gridColumn: "1", minHeight: 0 }}>
          <h3>Response visualizer</h3>
          {/* TODO: Indicate that the response visualizer requires ngrams to have been generated beforehand. */}
          <textarea disabled={Object.keys(ngrams).length === 0} id="response-visualizer" onChange={(e) => listNextValues(e.target.value)} style={{ boxSizing: "border-box", fieldSizing: "content", overflowY: "auto", width: "100%" }} />
          <div style={{ flex: "1 1 0", minHeight: 0, overflowY: "auto" }}>
            <table>
              {/* TODO: Consider sticky headers. */}
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Next value</th>
                  <th style={{ textAlign: "right" }}>Odds</th>
                </tr>
              </thead>
              <tbody>
                {nextValueOptions.map(nextValueOption => (
                  <tr key={nextValueOption.key}>
                    {/* TODO: Perhaps more clearly indicate that a next value with length less than the (configured) next-value length indicates the end of generation. */}
                    <td style={{ textAlign: "left" }}><textarea readOnly={true} style={{ boxSizing: "border-box", fieldSizing: "content", resize: "none" }} value={nextValueOption.nextValue} /></td>
                    <td style={{ textAlign: "right" }}>{`${nextValueOption.occurrencesPercent.toFixed(8)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
        <div style={{ display: "flex", flexDirection: "column", gridColumn: "2", minHeight: 0 }}>
          <h3 id="most-common-ngrams-heading">Most common {generatedOrder === null ? "n" : `${generatedOrder}-`}grams</h3>
          <div style={{ flex: "1 1 0", minHeight: 0, overflowY: "auto" }}>
            {/* TODO: Indicate that the list(/table) of most common ngrams requires ngrams to have been generated beforehand. */}
            <table aria-labelledby="most-common-ngrams-heading">
              {/* TODO: Consider sticky headers. */}
              <thead>
                <tr>
                  <th style={{ textAlign: "right" }}>#</th>
                  <th style={{ textAlign: "left" }}>{generatedOrder === null ? "N" : `${generatedOrder}-`}gram</th>
                  <th style={{ textAlign: "right" }}>Odds</th>
                </tr>
              </thead>
              <tbody>
                {ngramByOccurrencesPercent.map((ngramAndOccurrencesPercent, index) => (
                  <tr key={index}>
                    <td style={{ textAlign: "right" }}>{index + 1}.</td>
                    {/* TODO: Perhaps more clearly indicate that a next value with length less than the (configured) next-value length indicates the end of generation. */}
                    <td style={{ textAlign: "left" }}><textarea readOnly={true} style={{ boxSizing: "border-box", fieldSizing: "content", resize: "none" }} value={ngramAndOccurrencesPercent[0]} /></td>
                    <td style={{ textAlign: "right" }}>{`${ngramAndOccurrencesPercent[1].toFixed(8)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <h3>Text generator</h3>
      <form onSubmit={generateText} style={{ display: "grid", gridTemplateColumns: "max-content 1fr" }}>
        <label htmlFor="output-length-cap" style={{ gridColumn: "1" }}>Output length cap:</label>
        <div style={{ gridColumn: "2", textAlign: "left" }}>
          <input id="output-length-cap" inputMode="numeric" min="0" onChange={(e) => setOutputLengthCap(Math.floor(Number(e.target.value)))} type="number" value={outputLengthCap} />
          {expectedAverageOutputLength !== null && <span>(With no cap, output text is expected to have an average length of <output htmlFor="input-text order next-value-length output-length-cap newlines-are-end">{Math.round(expectedAverageOutputLength)}</output>.)</span>}
        </div>
        <div style={{ gridColumn: "1 / -1", textAlign: "left" }}>
          <input id="random-start" onChange={() => setStartRandom(previousStartRandom => !previousStartRandom)} type="checkbox" />
          <label htmlFor="random-start">Start with a random {generatedOrder === null ? "n" : `${generatedOrder}-`}gram</label>
        </div>
        <button disabled={Object.keys(ngrams).length === 0} style={{ gridColumn: "1 / -1" }} type="submit">Generate text</button>
        
        <h4 id="generated-texts-heading" style={{ gridColumn: "1 / -1" }}>Generated texts</h4>
        {/* A fifth of the view height is allotted to each of the input text box, the first blend-mode input text box (whether shown or not), the other input form fields, the response visualizer and the list of most common ngrams, and the tabulated output. */}
        <div style={{ gridColumn: "1 / -1", height: "20vh", overflowY: "auto", width: "100%" }}>
          <table aria-labelledby="generated-texts-heading">
            {/* TODO: Consider sticky headers. */}
            <thead>
              <tr>
                <th style={{ textAlign: "right" }}>#</th>
                <th style={{ textAlign: "right" }}>Order</th>
                <th style={{ textAlign: "right" }}>Next-value length</th>
                <th style={{ textAlign: "right" }}>Output length cap</th>
                <th>Line endings are end of generation</th>
                <th>Random start</th>
                <th style={{ textAlign: "right" }}>Output length</th>
                <th>Ended naturally</th>
                <th style={{ textAlign: "right" }}>Input-text ID</th>
                <th style={{ textAlign: "right" }}>Elapsed milliseconds</th>
                <th style={{ textAlign: "left" }}>Generated text</th>
              </tr>
            </thead>
            <tbody>
              {outputs.map((output, index) => (
                <tr key={index}>
                  <td style={{ textAlign: "right" }}><output>{index + 1}.</output></td>
                  <td style={{ textAlign: "right" }}><output htmlFor="order">{output.order}</output></td>
                  <td style={{ textAlign: "right" }}><output htmlFor="next-value-length">{output.nextValueLength}</output></td>
                  <td style={{ textAlign: "right" }}><output htmlFor="output-length-cap">{output.outputLengthCap}</output></td>
                  <td><output htmlFor="newlines-are-end">{output.newlinesAreEnd.toString()}</output></td>
                  <td><output htmlFor="random-start">{output.startRandom.toString()}</output></td>
                  <td style={{ textAlign: "right" }}><output htmlFor="output-length-cap">{output.text.length}</output></td>
                  <td><output htmlFor="input-text order random-start next-value-length output-length-cap newlines-are-end">{output.endedNaturally.toString()}</output></td>
                  <td style={{ textAlign: "right" }}><output htmlFor="input-text">{output.inputTextId}</output></td>
                  <td style={{ textAlign: "right" }}><output htmlFor="input-text order random-start next-value-length output-length-cap">{output.elapsedMilliseconds.toFixed(3)}</output></td>
                  {/* TODO: Indicate (configurably) each ngram and next value in generated outputs. */}
                  <td style={{ textAlign: "left" }}><output htmlFor="input-text order random-start next-value-length output-length-cap newlines-are-end"><textarea readOnly={true} style={{ boxSizing: "border-box", fieldSizing: "content", maxHeight: "20vh", overflowY: "auto", width: "100%" }} value={output.text} /></output></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button disabled={outputs.length === 0} onClick={clearGeneratedTexts} style={{ gridColumn: "1 / -1" }} type="button">Clear generated texts</button>
      </form>
    </>
  );
}

export default App;
