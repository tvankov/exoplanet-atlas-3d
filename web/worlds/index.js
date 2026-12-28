// The places, from the Earth outwards, and the way to open one.
import { openWorld } from "./kit.js";

export const PLACES = [
  ["moon", "apollo11"], ["moon", "shackleton"], ["moon", "farside"], ["moon", "eclipse"],
  ["asteroids", "bennu"], ["asteroids", "apophis"],
  ["planets", "venera"], ["planets", "venusclouds"], ["planets", "mercury"], ["planets", "parker"], ["planets", "jezero"], ["planets", "olympus"], ["planets", "valles"], ["planets", "marsevening"], ["planets", "phobos"],
  ["belt", "beltflight"], ["belt", "vesta"], ["belt", "occator"], ["belt", "ahuna"],
  ["outer", "miranda"], ["outer", "triton"], ["outer", "iapetus"], ["outer", "mimas"], ["outer", "arrokoth"], ["outer", "rosetta"],
  ["home", "lavatube"], ["home", "co2jets"], ["home", "aurora"], ["home", "moonbirth"], ["home", "chelyabinsk"],
  ["giants", "cassini"], ["giants", "galileo"], ["giants", "juno"], ["giants", "uranus"], ["giants", "neptune"],
  ["deep", "atlas3i"], ["deep", "voyager"], ["deep", "redgiant"],
  ["launch", "saturnfive"],
  ["skies", "leonids"], ["skies", "totality"], ["skies", "omegacen"],
  ["orbit", "spacewalk"], ["orbit", "reentry"], ["orbit", "earthrise"],
  ["marsfilm", "skycrane"], ["marsfilm", "marsflood"],
  ["starfilm", "orion"], ["starfilm", "nova"], ["starfilm", "lightecho"], ["starfilm", "heatwave"],
  ["extreme", "gammaburst"], ["extreme", "stars2"], ["extreme", "quasar"], ["extreme", "plunge"], ["extreme", "firststars"],
  ["wild", "iofire"], ["wild", "daphnis"], ["wild", "enceladusjets"], ["wonder", "europaglow"], ["wonder", "dustdevil"],
];

export async function loadPlace(id) {
  const [file] = PLACES.find((p) => p[1] === id);
  return (await import(`./${file}.js`))[id];
}

export async function openPlace(id, lang = "en", opts = {}) {
  return openWorld(await loadPlace(id), lang, opts);
}
