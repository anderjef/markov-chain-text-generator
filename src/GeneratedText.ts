class GeneratedText {
  public elapsedMilliseconds: number;
  public endedNaturally: boolean;
  public inputTextId: number;
  public newlinesAreEnd: boolean;
  public nextValueLength: number;
  public order: number;
  public outputLengthCap: number;
  public startRandom: boolean;
  public text: string;

  constructor(elapsedMilliseconds: number, endedNaturally: boolean, inputTextId: number, newlinesAreEnd: boolean, nextValueLength: number, order: number, outputLengthCap: number, startRandom: boolean, text: string) {
    this.elapsedMilliseconds = elapsedMilliseconds;
    this.endedNaturally = endedNaturally;
    this.inputTextId = inputTextId;
    this.newlinesAreEnd = newlinesAreEnd;
    this.nextValueLength = nextValueLength;
    this.order = order;
    this.outputLengthCap = outputLengthCap;
    this.startRandom = startRandom;
    this.text = text;
  }
}

export default GeneratedText;
