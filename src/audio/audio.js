export class AudioSys {
  constructor() { this.ready = false; }
  async unlock() { this.ready = true; }
  setVolumes() {}
  setListener() {}
  play() {}
  loop() { return { setVolume() {}, setPos() {}, stop() {} }; }
  setAmbience() {}
  update() {}
}
