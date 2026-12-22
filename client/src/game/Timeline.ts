/** Snapshots remembered when judging the connection: 3 seconds. */
const WINDOW = 90;
/** When snapshots stop coming, rivals keep moving the way they were going for this long. */
export const COAST_MS = 100;
const MIN_DELAY = 70, MAX_DELAY = 400;

/**
 * Decides which moment of the match to draw. Rivals are shown slightly in the past, so there are
 * always two snapshots to blend between; how far depends on how unevenly snapshots arrive. All times are ms.
 */
export class Timeline {
  /** How far behind the fastest delivery we draw. */
  delay = 100;
  private lags: number[] = []; // server time minus local time, one per snapshot
  private offset = 0;
  private play = NaN;
  private last = 0;

  receive(serverT: number, now: number) {
    this.lags.push(serverT - now);
    if (this.lags.length > WINDOW) this.lags.shift();
    this.offset = Math.max(...this.lags);
    // Late enough for 19 of every 20 snapshots, plus one tick to blend toward.
    const late = this.lags.map((l) => this.offset - l).sort((a, b) => a - b)[Math.floor((this.lags.length - 1) * 0.95)];
    this.delay = Math.min(MAX_DELAY, Math.max(MIN_DELAY, late + 40));
  }

  /** Server time to draw now. Runs up to 12% fast or slow to reach its goal, so a change of delay is never seen as a jump. */
  advance(now: number) {
    const goal = now + this.offset - this.delay, dt = now - this.last;
    this.last = now;
    if (Number.isNaN(this.play) || Math.abs(goal - this.play - dt) > 1000) return (this.play = goal);
    const off = goal - (this.play + dt), most = dt * 0.12;
    return (this.play += dt + Math.min(most, Math.max(-most, off)));
  }
}
