// GalaxyController.js
// Story controller for the Galaxy "Office break" selfie lens.
// Cards pile up -> open mouth -> bar at mouth -> bite -> silk -> tap headband -> "time for me" -> pack + tagline.
// Layout: every element is placed at runtime from its Figma rect (430x932 frame), so it fits any screen.

//@input SceneObject root {"hint":"GALAXY container (full frame); elements are found by name under it"}
//@input Component.Camera orthoCam
//@input Component.Camera perspCam
//@input SceneObject headBinding
//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"FACE PLACEMENT (head-space cm)"}
//@input vec3 mouthPoint = {0, 2.5, 9.5}
//@input float barWidth = 13.4
//@input vec3 chunkEatPoint = {0, 2.4, 9.8} {"hint":"Head-space cm of the mouth: the snapped-off chunk rises to here, stops, and shrinks away when bitten"}
//@input SceneObject bar3D {"hint":"3D Galaxy bar (Galaxy_Bar_Animated_Optimized) under the head binding: plays its clip (with the break built in) when the mouth opens; its chunk disappears when the mouth closes (the bite) or when the clip ends. Place it in the Scene panel"}
//@input vec3 headbandPoint = {0, 16, 2}
//@input SceneObject headband3D {"hint":"3D headband under the head binding: floats over the chest to be tapped, then moves up onto the head. Its position / rotation / scale in the Scene panel IS where it sits on the head"}
//@input float headbandShadow = 0.7 {"hint":"How dark the thin contact shadow the 3D headband casts on the user is (0 = off)"}
//@input Asset.Material headbandContactMat {"hint":"GalaxyHeadbandContact material, put on the band when the lens runs (soft contact edge). The scene keeps the plain material so the band shows in the Scene panel"}
//@input Asset.Material headDepthMat {"hint":"GalaxyHeadDepth material: a copy of the Face Occluder drawn with it (made at start) gives the band its soft contact edge"}
//@input Component.Camera headDepthCam {"hint":"Head Depth Camera: renders the head's depth for the band's soft contact edge"}
//@input Asset.Material headbandGlow {"hint":"Glow behind the floating 3D headband (the old headband image's glow, without the band)"}
//@input float headbandWidth = 22.1
//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"TIMING (seconds)"}
//@input float cardStagger = 0.1 {"hint":"Gap between card arrivals"}
//@input float vibrateEvery = 2.0 {"hint":"Average seconds between wiggles (4-5 cards wiggle at a time)"}
//@input float vibrateStrength = 1.0 {"hint":"0 = cards never vibrate"}
//@input float biteToSilk = 0.7 {"hint":"Seconds after the bite before the lower notifications start leaving"}
//@input float pourDuration = 3.5 {"hint":"Seconds the chocolate takes to pour over the office"}
//@input float silkToHeadband = 0.6 {"hint":"Extra seconds after those notifications have left before the headband prompt"}
//@input float timeForMeHold = 2.6
//@input int timeForMeOption = 0 {"widget":"combobox","values":[{"label":"انغمسي في لحظتك","value":0},{"label":"عيشي جوّك","value":1},{"label":"لحظتك، على كيفك","value":2}],"hint":"Which line shows after the headband is on (the client's three options)"}
//@input Asset.Texture[] timeForMeTextures {"hint":"The three option images, in the same order as the list above"}
//@input float restartDelay = 0.6
//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"MOUTH (JawOpen, 0 = closed, 1 = wide open)"}
//@input Asset.RenderMesh mouthFaceMesh {"hint":"Face Mesh asset whose JawOpen weight measures the mouth (drawn by 'Mouth Tracking Face' on a layer no camera renders). Empty = Lens Studio's built-in open/close events (they fire at roughly 0.25)"}
//@input float mouthOpenAt = 0.4 {"widget":"slider","min":0.1,"max":1.0,"step":0.05,"hint":"How far the jaw must open to count as 'mouth open'"}
//@input float mouthCloseAt = 0.25 {"widget":"slider","min":0.0,"max":0.9,"step":0.05,"hint":"The mouth counts as closed again (the bite) once the jaw drops below this"}
//@ui {"widget":"separator"}
//@ui {"widget":"label", "label":"SOUND"}
//@input Component.AudioComponent officeLoop {"hint":"Office ambience: loops from the start, fades out when the chocolate pours"}
//@input Component.AudioComponent[] notifSounds {"hint":"Notification pings, used in turn as cards land and wiggle"}
//@input Component.AudioComponent whoosh {"hint":"Plays when the Galaxy bar pops in"}
//@input Component.AudioComponent music {"hint":"Galaxy Bride music stem: starts as the headband goes on, loops to the end"}
//@input float musicCrossfade = 4.0 {"hint":"Seconds the office sound takes to fade out while the song fades in"}
//@input bool haptics = true {"hint":"Vibrate the phone with the notifications (iPhone only)"}
//@ui {"widget":"separator"}
//@input bool debugFakeMouth = false {"hint":"Editor preview only: open and close the mouth automatically"}
//@input bool debugSkipToSilk = false {"hint":"Editor preview only: start straight after the bite (the headband prompt)"}
//@input bool debugCompareHeadband = false {"hint":"Editor preview only: old 2D headband image (left), 3D headband (middle) and the 3D headband with its original lit material (right)"}
//@input Asset.Material headbandOldMat {"hint":"Editor comparison only: the 3D headband's original lit material, shown on the right-hand copy"}
//@input bool debugLog = false

// ---------- Figma layout spec ----------
// r: [x, y, w, h] in the 430x932 frame. h: L/C/R = which screen edge the element keeps its distance to.
// m: COVER = scale with the screen like a full-bleed layer (v: T/B/C = edge it hugs).
var SPEC = {
    // five notifications (client batch 2): the top three sit BEHIND the user (back layer), the bottom two in front.
    // New cards (card2_*) are 738x279 images (card body ~82% of the width); a bit bigger than before for legibility.
    card_people_dqiqa: { r: [0, 112, 243, 114], h: "L" },
    card2_yalla: { r: [175, 200, 255, 96.4], h: "R" },
    card2_latansa: { r: [0, 290, 255, 96.4], h: "L" },
    // the bottom two: one each side - wenik on the right, raddi bottom-left BELOW the 3D bar (which floats in at the
    // left of the chest) and above Snapchat's button
    card2_wenik: { r: [190, 440, 255, 96.4], h: "R" },
    card2_raddi: { r: [0, 652, 255, 96.4], h: "L" },

    logo: { r: [135.47, 51.51, 160.05, 60.99], h: "C" },
    prompt_open_mouth: { r: [236.5, 555, 147, 53], h: "C" },   // right of the 3D bar, under wenik
    // Figma has it left of the mouth (59, 455); mirrored to the right so the bar never covers it
    prompt_take_bite: { r: [246.2, 455, 124.38, 44], h: "C" },
    prompt_headband: { r: [44.0, 463.13, 362.77, 92.71], h: "C" },   // "حطّي الجالكسي مود باند" (put on headband hint.png), same letter size and centre as the old prompt
    headband_float: { r: [103.76, 520.8, 245.06, 161.43], h: "C" },
    tap_hand: { r: [259.85, 633.77, 52.38, 49.23], h: "C" },
    prompt_time_for_me: { r: [30, 560, 370, 94.6], h: "C" },   // the option images are 1080x276 (text centred in them); centred, ~1.5x the first size

    // Figma y 640.85, lowered by 10% of the screen (93.2 of 932) per the client
    silk_bottom: { r: [0, 734.05, 430, 291.15], m: "COVER", v: "B" },
    // Figma Rectangle 7: gold gradient across the top, on screen from the first frame (never pours in)
    top_gradient: { r: [0, 0, 430, 238], m: "COVER", v: "T" },
    top_gradient_over: { r: [0, 0, 430, 238], m: "COVER", v: "T" },   // same gradient over the user + headband (GalaxyGradientOver, masked)

    // Figma [5.38, 500.97, 229.16, 135.53]; 15% bigger and 45 further right per the client (taglines 20 left)
    // moved 80 down (client: the lock-up covered part of the face); the pack also 25 right. The tagline stays
    // 10 in from its old spot so its first word isn't cut by the screen edge.
    pack: { r: [58.19, 570.81, 263.53, 155.86], h: "L" },
    tagline_3ishi: { r: [218.68, 613.08, 149.23, 84.09], h: "R" },
    tagline_3ishi_glow: { r: [227.03, 615.77, 134.15, 69.06], h: "R" },
    tagline_matamtha: { r: [150.97, 665.85, 225.38, 114.01], h: "R" },
    tagline_matamtha_glow: { r: [150.97, 665.85, 225.38, 114.01], h: "R" }
};
// Face-following elements: bite point / anchor inside the image, 0..1 from top-left, and extra rotation (deg).
// float: Figma rect where the element waits before it flies to the face (followMix 0 = float, 1 = on the face).
var FOLLOW = {
    bar_full:    { at: "mouth", pivot: [0.669, 0.068], angle: 0, float: [149.5, 565, 131, 190] },
    bar_bitten:  { at: "mouth", pivot: [0.649, 0.07], angle: 0 },
    headband_on: { at: "head", pivot: [0.498, 0.498], angle: 0 }
};
var FULLSCREEN = ["office_bg", "silk_choc_bg", "person"];
// Shader layers: alpha `a` drives revealProgress, a diagonal sweep from the screen's top-left corner to its
// bottom-right (the same screen-space line in every silk shader). Optional `prop` follows `sparkle`
// (resting value -> finale value).
// silk_choc_bg = GalaxySilkPhoto3: the clean silk art, animated cloth (travelling ripples, sliding sheen,
// breathing zoom); the finale turns the sheen up. silk_bottom = GalaxySilkBand (the gold satin in front).
var SHADER = {
    silk_choc_bg: { prop: "sheenAmount", rest: 0.45, finale: 0.75 },
    silk_bottom: {}
};
// arrival order; the cards stay put (only their icons move) until the silk sends them all out
var CARD_ORDER = ["card_people_dqiqa", "card2_yalla", "card2_latansa", "card2_wenik", "card2_raddi"];

// ---------- tiny tween scheduler (owned here so reset can kill everything) ----------
var now = 0;
var tweens = [];
var Ease = {
    linear: function(t) { return t; },
    outCubic: function(t) { return 1 - Math.pow(1 - t, 3); },
    inQuad: function(t) { return t * t; },
    outQuad: function(t) { return 1 - (1 - t) * (1 - t); },
    inCubic: function(t) { return t * t * t; },
    inOutSine: function(t) { return -(Math.cos(Math.PI * t) - 1) / 2; },
    outBack: function(t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
};
function tween(dur, fn, ease, delay, done) {
    var t = { start: now + (delay || 0), dur: Math.max(dur, 0.0001), fn: fn, ease: ease || Ease.outCubic, done: done, dead: false };
    tweens.push(t);
    return t;
}
function wait(sec, fn) { return tween(0.0001, null, Ease.linear, sec, fn); }
// Newest alpha animation on an element wins: kill older ones, including ones still waiting on a delay,
// so a fast user action (tap, mouth) can't be undone by an intro tween that starts later.
function claim(e, t) {
    if (!e) return t;
    for (var i = 0; i < tweens.length; i++) if (tweens[i] !== t && tweens[i].el === e) tweens[i].dead = true;
    if (t) t.el = e;
    return t;
}
function tickTweens() {
    var list = tweens.slice();
    for (var i = 0; i < list.length; i++) {
        var t = list[i];
        if (t.dead || now < t.start) continue;
        var p = Math.min(1, (now - t.start) / t.dur);
        if (t.fn) t.fn(t.ease(p), p);
        if (p >= 1) { t.dead = true; if (t.done) t.done(); }
    }
    tweens = tweens.filter(function(t) { return !t.dead; });
}
function lerp(a, b, t) { return a + (b - a) * t; }

// ---------- elements ----------
var E = {};
var aspect = 0.5625;

function findByName(obj, name) {
    if (obj.name === name) return obj;
    for (var i = 0; i < obj.getChildrenCount(); i++) {
        var r = findByName(obj.getChild(i), name);
        if (r) return r;
    }
    return null;
}

function initElement(name) {
    var so = findByName(script.root, name);
    if (!so) { print("GalaxyController: missing element " + name); return null; }
    var img = so.getComponent("Component.Image");
    var e = {
        name: name, so: so, st: so.getComponent("Component.ScreenTransform"), img: img, mat: null, texAspect: 1,
        base: { cx: 0, cy: 0, hw: 1, hh: 1 }, ox: 0, oy: 0, sc: 1, a: 0, rot: 0, piv: [0, 0],
        bob: 0, bobSpeed: 1, phase: Math.random() * 6.28, pulse: 0, twinkle: 0, faceMul: false,
        icon: CARD_ORDER.indexOf(name) >= 0, vibT: -1,
        full: FULLSCREEN.indexOf(name) >= 0, follow: FOLLOW[name] || null, spec: SPEC[name] || null, lastA: -1,
        shader: SHADER[name] !== undefined, sparkle: SHADER[name] ? SHADER[name].rest : 0
    };
    if (img) {
        img.mainMaterial = img.mainMaterial.clone();
        e.mat = img.mainMaterial;
        var tex = e.mat.mainPass.baseTex;
        if (tex && tex.getWidth() > 0) e.texAspect = tex.getWidth() / tex.getHeight();
        // cards use GalaxyCard: the icon animates in the shader; give each copy its own rhythm
        if (e.icon) e.mat.mainPass.iconPhase = Math.random() * 6.28;
    }
    if (e.follow) {
        var p = e.follow.pivot;
        e.piv = [p[0] * 2 - 1, 1 - p[1] * 2];
        e.st.pivot = new vec2(e.piv[0], e.piv[1]);
        e.faceMul = true;
        if (e.follow.float) e.floatSpec = { r: e.follow.float, h: "C" };
    }
    E[name] = e;
    return e;
}

function figmaRect(spec) {
    var W = aspect, H = 1;
    var x = spec.r[0], y = spec.r[1], w = spec.r[2], h = spec.r[3];
    var fx = x + w / 2, fy = y + h / 2, px, py, s;
    if (spec.m === "COVER") {
        s = Math.max(W / 430, H / 932);
        px = W / 2 + (fx - 215) * s;
        if (spec.v === "B") py = H - (932 - fy) * s;
        else if (spec.v === "T") py = fy * s;
        else py = H / 2 + (fy - 466) * s;
    } else {
        s = H / 932;
        if (spec.h === "L") px = fx * s;
        else if (spec.h === "R") px = W - (430 - fx) * s;
        else px = W / 2 + (fx - 215) * s;
        py = fy * s;
    }
    return { cx: px / W * 2 - 1, cy: 1 - py / H * 2, hw: w * s / W, hh: h * s / H };
}

function layoutAll() {
    for (var k in E) {
        var e = E[k];
        if (e.spec && !e.flying) e.base = figmaRect(e.spec);
    }
}

// ---------- face ----------
var faceVisible = false;
var faceVis = 0; // smoothed 0..1

function facePose(cfg, widthCm, pt) {
    var wt = script.headBinding.getTransform().getWorldTransform();
    var cam = script.perspCam;
    var camT = cam.getSceneObject().getTransform();
    var right = camT.getWorldRotation().multiplyVec3(vec3.right());
    var p = wt.multiplyPoint(pt);
    var ws = script.headBinding.getTransform().getWorldScale().x;
    var half = right.uniformScale(widthCm * ws / 2);
    var s0 = cam.worldSpaceToScreenSpace(p);
    var sr = cam.worldSpaceToScreenSpace(p.add(half));
    var sl = cam.worldSpaceToScreenSpace(p.sub(half));
    var su = cam.worldSpaceToScreenSpace(wt.multiplyPoint(pt.add(new vec3(0, 5, 0))));
    var dxw = (sr.x - sl.x) * aspect, dyw = sr.y - sl.y;
    var wH = Math.sqrt(dxw * dxw + dyw * dyw);
    var dx = (su.x - s0.x) * aspect, dy = su.y - s0.y;
    var roll = -Math.atan2(dx, -dy);
    return { px: s0.x * 2 - 1, py: 1 - s0.y * 2, wH: wH, rot: roll + (cfg.angle || 0) * Math.PI / 180 };
}

function updateFollow(e) {
    var cfg = e.follow;
    var pose = cfg.at === "mouth"
        ? facePose(cfg, script.barWidth, script.mouthPoint)
        : facePose(cfg, script.headbandWidth, script.headbandPoint);
    var hw = pose.wH / aspect;
    var hh = pose.wH / e.texAspect;
    e.fbase = { cx: pose.px - e.piv[0] * hw, cy: pose.py - e.piv[1] * hh, hw: hw, hh: hh };
    e.frot = pose.rot;
    return pose;
}

// Place a face-following element: on the face, or blended from its float rect while it flies there.
function placeFollow(e) {
    var m = e.floatSpec ? e.followMix : 1;
    if (m >= 1) {
        if (e.fbase) { e.base = e.fbase; e.rot = e.frot; }
        return;
    }
    var fl = figmaRect(e.floatSpec), tb = e.fbase || fl;
    e.base = { cx: lerp(fl.cx, tb.cx, m), cy: lerp(fl.cy, tb.cy, m), hw: lerp(fl.hw, tb.hw, m), hh: lerp(fl.hh, tb.hh, m) };
    e.rot = lerp(0, e.fbase ? e.frot : 0, m);
}

// ---------- per-frame apply ----------
function applyElement(e) {
    var t = now + e.phase;
    if (!e.full) {
        // notification wiggle: the card rocks side to side about its centre and settles (decaying wiggle),
        // with only a hint of sideways shake
        var vib = 0, vibR = 0, vibS = 0;
        if (e.vibT >= 0) {
            var tv = now - e.vibT;
            if (tv < 0) {
                // second card of a pair, still waiting for its turn
            } else if (tv < 1.1) {
                var env = Math.exp(-tv * 3.6) * Math.min(1, tv / 0.05) * script.vibrateStrength;
                vibR = 0.09 * env * Math.sin(tv * 30);
                vib = 0.014 * env * Math.sin(tv * 30 + 1.6);
            } else e.vibT = -1;
        }
        var b = e.base, sc = e.sc * (1 + e.pulse * Math.sin(t * 3.2)) * (1 + vibS);
        var hw = b.hw * sc, hh = b.hh * sc;
        var pX = b.cx + e.piv[0] * b.hw, pY = b.cy + e.piv[1] * b.hh;
        var cx = pX - e.piv[0] * hw + e.ox + vib;
        if (e.hidden && compareHB()) { cx += CMP_DX_2D; hw *= CMP_SCALE; hh *= CMP_SCALE; }
        var cy = pY - e.piv[1] * hh + e.oy + e.bob * Math.sin(t * e.bobSpeed);
        var r = e.st.anchors;
        r.setSize(new vec2(hw * 2, hh * 2));
        r.setCenter(new vec2(cx, cy));
        e.st.anchors = r;
        e.st.rotation = quat.angleAxis(e.rot + vibR, vec3.forward());
    }
    var a = e.a * (1 - e.twinkle * (0.5 + 0.5 * Math.sin(t * 2.3)));
    if (e.faceMul) a *= lerp(1, faceVis, e.floatSpec ? e.followMix : 1);   // a floating bar shows even without a face
    if (a < 0.002) a = 0;
    if (e.shader) {
        e.img.enabled = a > 0;
        if (a > 0) {
            var mp = e.mat.mainPass;
            mp.revealProgress = a;
            mp.aspect = aspect;
            if (SHADER[e.name].prop) mp[SHADER[e.name].prop] = e.sparkle;
        }
    } else if (e.img && e.hidden && !compareHB()) {
        if (e.img.enabled) e.img.enabled = false;           // invisible slot (the 3D headband floats there)
    } else if (e.img) {
        if (a !== e.lastA) {
            e.img.enabled = a > 0;
            if (a > 0) e.mat.mainPass.baseColor = new vec4(1, 1, 1, a);
            e.lastA = a;
        }
    }
}

// ---------- story ----------
var state = "idle";
var barShownAt = 0;
var mouthOpen = false;
// The mouth, measured: face tracking's JawOpen weight (0..1). It counts as open from mouthOpenAt and as closed
// again below mouthCloseAt (the gap keeps a jaw hovering near one value from flickering open/closed).
var jaw = 0, jawLive = false;
function initMouth() {
    var ctrl = script.mouthFaceMesh ? script.mouthFaceMesh.control : null;
    if (!ctrl || !ctrl.onExpressionWeightsUpdate) return;
    ctrl.onExpressionWeightsUpdate.add(function(w) {
        for (var i = 0; i < w.names.length; i++) if (w.names[i] === "JawOpen") { jaw = w.values[i]; jawLive = true; break; }
    });
}
function updateMouth() {
    if (!jawLive || isFakeMouth()) return;
    if (!faceVisible) jaw = 0;
    if (!mouthOpen && jaw >= script.mouthOpenAt) onMouthOpened();
    else if (mouthOpen && jaw <= script.mouthCloseAt) onMouthClosed();
}

function setAll(name, props) { var e = E[name]; if (!e) return; for (var k in props) e[k] = props[k]; }
function fade(name, to, dur, delay, ease, done) {
    var e = E[name]; if (!e) return;
    var from = null;
    claim(e, tween(dur, function(p) { if (from === null) from = e.a; e.a = lerp(from, to, p); }, ease || Ease.inOutSine, delay, done));
}
function slideIn(name, fromOx, fromOy, dur, delay, pop) {
    var e = E[name]; if (!e) return;
    e.a = 0;
    claim(e, tween(dur, function(p, raw) {
        e.a = Math.min(1, raw * 2.2);
        e.ox = fromOx * (1 - p); e.oy = fromOy * (1 - p);
        if (pop) e.sc = lerp(pop, 1, p);
    }, pop ? Ease.outBack : Ease.outCubic, delay));
}
function slideOut(name, toOx, toOy, dur, delay) {
    var e = E[name]; if (!e) return;
    var ox0 = null, oy0 = 0, a0 = 1;
    claim(e, tween(dur, function(p) {
        if (ox0 === null) { ox0 = e.ox; oy0 = e.oy; a0 = e.a; }
        e.ox = ox0 + toOx * p; e.oy = oy0 + toOy * p; e.a = a0 * (1 - p);
    }, Ease.inCubic, delay));
}
function sideOf(name) { return SPEC[name] && SPEC[name].h === "R" ? 1 : -1; }
function log(s) { if (script.debugLog) print("[Galaxy] " + s); }

function resetVisuals() {
    tweens = [];
    for (var k in E) {
        var e = E[k];
        e.ox = 0; e.oy = 0; e.sc = 1; e.a = 0; e.rot = 0; e.bob = 0; e.pulse = 0; e.twinkle = 0;
        e.flying = false; e.lastA = -1; e.followMix = 1; e.vibT = -1;
        if (SPEC[k]) e.spec = SPEC[k];
        if (e.shader) e.sparkle = SHADER[k].rest;
    }
    setAll("office_bg", { a: 1 });
    setAll("person", { a: 1 });
    setAll("logo", { a: 1 });
    hb3.on = false; hb3.m = 0; hb3.pop = 0;
    setAll("top_gradient", { a: 1 });
    setAll("top_gradient_over", { a: 1 });
    layoutAll();
}

// ---------- sound + haptics ----------
var lastPing = -1;
var officeVol = 0.7, musicVol = 1.0;
function play(c, loops) { if (c) { if (c.isPlaying()) c.stop(false); c.play(loops); } }
function stopSound(c, fadeSec) {
    if (!c || !c.isPlaying()) return;
    if (fadeSec > 0) { c.fadeOutTime = fadeSec; c.stop(true); } else c.stop(false);
}
// The phone itself buzzes with a notification (HapticFeedbackSystem: iPhone only, a no-op elsewhere).
function phoneBuzz() {
    if (!script.haptics) return;
    try { global.hapticFeedbackSystem.hapticFeedback(HapticFeedbackType.Vibration); } catch (err) {}
}
// One notification: a ping (never the same one twice in a row) and a phone buzz.
function notify() {
    var list = script.notifSounds;
    if (list && list.length) {
        var i = Math.floor(Math.random() * list.length);
        if (list.length > 1 && i === lastPing) i = (i + 1) % list.length;
        lastPing = i;
        play(list[i], 1);
    }
    phoneBuzz();
}

// While the notifications are up, each one buzzes like a phone every so often (random, so they never sync).
// Cards wiggle in groups of 2-3 different cards, each starting a moment after the previous one so they
// overlap without moving in sync.
var nextWiggle = 0;
function vibrateCards() {
    if (state === "silk" || state === "flying" || state === "timeForMe" || state === "finale" || state === "end") return;
    if (now < nextWiggle) return;
    var ready = [];
    for (var i = 0; i < CARD_ORDER.length; i++) {
        var e = E[CARD_ORDER[i]];
        if (e && e.a > 0.9 && e.vibT < 0) ready.push(e);
    }
    var count = Math.min(ready.length, 2 + (Math.random() < 0.5 ? 1 : 0));   // 2-3 of the five cards
    if (count < 1) return;
    var start = now;
    for (var j = 0; j < count; j++) {
        var pick = ready.splice(Math.floor(Math.random() * ready.length), 1)[0];
        pick.vibT = start;
        start += 0.08 + Math.random() * 0.17;
    }
    // after the bite the remaining notifications buzz half as often
    var calm = state === "calm" || state === "waitTap" ? 2 : 1;
    nextWiggle = now + calm * script.vibrateEvery * (0.6 + 0.6 * Math.random());
    notify();                                                   // each wiggle group rings and buzzes
}

function startStory() {
    resetVisuals();
    resetBar3D();
    state = "cards";
    log("cards");
    // sound: the office hums from the first frame; the song only starts with the chocolate
    stopSound(script.music, 0);
    if (script.music) script.music.volume = musicVol;
    if (script.officeLoop) { script.officeLoop.volume = officeVol; if (!script.officeLoop.isPlaying()) script.officeLoop.play(-1); }
    // 1-2: notifications pop in quickly one by one and stay where they land (their icons keep moving);
    // every other card rings and buzzes as it lands
    for (var i = 0; i < CARD_ORDER.length; i++) {
        slideIn(CARD_ORDER[i], 0.25 * sideOf(CARD_ORDER[i]), 0, 0.35, 0.3 + i * script.cardStagger, 0.8);
        if (i % 2 === 0) wait(0.3 + i * script.cardStagger + 0.12, notify);
    }
    nextWiggle = now + 0.3 + CARD_ORDER.length * script.cardStagger + 0.5;
    // 3: the 3D bar floats in below the mouth, then the open-mouth prompt
    wait(0.3 + CARD_ORDER.length * script.cardStagger + 0.45, barFloatIn);
}

// The bar floats in (the first second of the bar clip) and holds there below the mouth until it opens.
function barFloatIn() {
    state = "barIn";
    log("bar in");
    play(script.whoosh, 1);
    startBar3D();
    wait(BAR_SETTLED, function() {
        if (state !== "barIn") return;
        if (bar3d && bar3d.player) bar3d.player.pauseClip(BAR_CLIP);
        showOpenPrompt();
    });
}

// The mouth is ignored until "إفتح فمك" has fully slid in; if it is already open by then, that counts as the open.
var PROMPT_SHOWN = 0.5;
function showOpenPrompt() {
    state = "promptIn";
    log("promptIn");
    slideIn("prompt_open_mouth", 0, -0.03, PROMPT_SHOWN, 0, 0.7);
    wait(0.6, function() { setAll("prompt_open_mouth", { pulse: 0.035 }); });
    wait(PROMPT_SHOWN, function() {
        if (state !== "promptIn") return;
        state = "waitOpen";
        log("waitOpen");
        if (mouthOpen) onMouthOpened();
        else if (isFakeMouth()) wait(1.5, onMouthOpened);
    });
}

function onMouthOpened() {
    mouthOpen = true;
    if (state !== "waitOpen") return;
    state = "waitBite";
    log("chunk up (jaw " + Math.round(jaw * 100) + "%)");
    // 4: the clip carries on: the bar winds up, the chunk snaps off and rises to the mouth (updateChunk)
    barShownAt = now;
    // the clip carries on from where it paused, so the GLB's whole break plays as built (wind-up, strain, snap)
    if (bar3d && bar3d.player) bar3d.player.resumeClip(BAR_CLIP);
    fade("prompt_open_mouth", 0, 0.3, 0);
    wait(0.3, function() { setAll("prompt_open_mouth", { pulse: 0 }); });
    if (isFakeMouth()) wait(2.4, onMouthClosed);
}

function onMouthClosed() {
    mouthOpen = false;
    tryBite();
}

// The bite: the chunk goes as soon as the mouth closes again, or when the clip ends - whichever comes first.
function tryBite() {
    if (state !== "waitBite" || !bar3d) return;
    var ended = bar3d.player ? (!bar3d.player.getClipIsPlaying(BAR_CLIP) && now - barShownAt > 0.5) : (now - bar3d.start >= BAR_CLIP_END);
    ended = (ended || clipTime() >= BAR_CLIP_END - 0.05) && chunkArrived();
    var snapped = bar3d.snapAt >= 0 && now - bar3d.snapAt >= 0.15;   // (closing the mouth before the snap doesn't bite)
    if ((!mouthOpen && now - barShownAt >= 0.3 && snapped) || ended) takeBite();
}

function takeBite() {
    if (state !== "waitBite") return;
    state = "bitten";
    log("bite");
    // 6: the bite: the chunk disappears (eaten)
    eatChunk();
    wait(script.biteToSilk, calmDown);
}

// After the bite the pile thins out: the lower notifications (around the chest, where the headband will float)
// slide away, the rest stay and buzz less often. The office keeps humming; the chocolate and the song wait for
// the headband to be put on.
var CARDS_OUT_AT_BITE = ["card2_wenik", "card2_raddi"];
function calmDown() {
    state = "calm";
    log("calm");
    for (var i = 0; i < CARDS_OUT_AT_BITE.length; i++) {
        var n = CARDS_OUT_AT_BITE[i];
        if (E[n] && E[n].a > 0) slideOut(n, 0.6 * sideOf(n), 0, 0.55, 0.05 + i * 0.12);
    }
    hideBar3D(0.5, 0.2);
    nextWiggle = Math.max(nextWiggle, now + 1.5);
    wait(0.6 + 0.12 * CARDS_OUT_AT_BITE.length + script.silkToHeadband, showHeadbandPrompt);
}

function silkIn() {
    state = "silk";
    log("silk");
    // once the headband is on: the silk takes over, the remaining notifications slide out to their own side
    for (var i = 0; i < CARD_ORDER.length; i++) {
        var n = CARD_ORDER[i];
        if (E[n] && E[n].a > 0) slideOut(n, 0.6 * sideOf(n), 0, 0.55, 0.05 + i * 0.05);
    }
    // sound: the office and the notifications go quiet, the Galaxy Bride music pours in with the chocolate
    var off = script.officeLoop, mus = script.music;
    if (mus) { mus.fadeInTime = 0; mus.volume = 0; play(mus, -1); }
    tween(script.musicCrossfade, function(p) {
        if (off) off.volume = officeVol * (1 - p);
        if (mus) mus.volume = musicVol * p;
    }, Ease.inOutSine, 0, function() { stopSound(off, 0); if (off) off.volume = officeVol; });
    // the chocolate and the gold band pour over the office together, on one front from the top-left corner
    var pour = script.pourDuration;
    fade("silk_choc_bg", 1, pour, 0.1, Ease.inOutSine);
    fade("silk_bottom", 1, pour, 0.1, Ease.inOutSine);         // same front, same moment as the chocolate
}

function showHeadbandPrompt() {
    state = "waitTap";
    log("waitTap");
    slideIn("prompt_headband", 0, -0.03, 0.5, 0, 0.7);
    slideIn("headband_float", 0, -0.08, 0.6, 0.15, 0.6);   // invisible tap slot
    hb3.on = true; hb3.m = 0; hb3.pop = 0;
    tween(0.55, function(p) { hb3.pop = p; }, Ease.outBack, 0.15);
    slideIn("tap_hand", 0.06, -0.06, 0.45, 0.6, 0.6);
    wait(0.8, function() {
        setAll("prompt_headband", { pulse: 0.03 });
        setAll("headband_float", { bob: 0.012, bobSpeed: 2.2 });   // (the tap hand animates itself: Snap tap hint)
    });
}

function onTap(pos) {
    if (state !== "waitTap") return;
    var hf = E.headband_float;
    if (!hf || hf.a < 0.5) return;
    var ax = pos.x * 2 - 1, ay = 1 - pos.y * 2;
    var b = hf.base;
    if (Math.abs(ax - b.cx) > b.hw * 1.6 || Math.abs(ay - b.cy) > b.hh * 1.8) return;
    putOnHeadband();
}

// ---------- 3D bar ----------
// Galaxy_Bar_Animated_Optimized.glb: an AnimationPlayer with one clip, "Scene" (3.54 s), with the break built in: the
// bar swings in (0-1 s), bends a little, its end chunk (Chunk_Pivot) strains at the break line from ~1.67 s, snaps off
// at CHUNK_SNAP, flips and rises, the bar recoils, and the chunk shrinks a little at the end. The script only steers
// where the chunk ends up: the mouth. (The previous GLB and its scripted break: Backup/GalaxyController_oldbar_*.)
var BAR_CLIP = "Scene", BAR_SETTLED = 1.0, BAR_CLIP_END = 3.54;   // seconds into the clip: float-in done / clip end
var bar3d = null;   // { obj, player, chunk, crumbs[], scale, start, eaten }
function findIn(obj, test) {
    if (test(obj)) return obj;
    for (var i = 0; i < obj.getChildrenCount(); i++) { var r = findIn(obj.getChild(i), test); if (r) return r; }
    return null;
}
function initBar3D() {
    var o = script.bar3D;
    if (!o) return;
    var po = findIn(o, function(x) { return x.getComponent("Component.AnimationPlayer") !== null; });
    var crumbs = [];
    for (var i = 1; i <= 3; i++) { var c = findIn(o, function(x) { return x.name === "SM_Galaxy_Crumb_0" + i; }); if (c) crumbs.push(c); }
    bar3d = { obj: o, player: po ? po.getComponent("Component.AnimationPlayer") : null,
        chunk: findIn(o, function(x) { return x.name === "Chunk_Pivot"; }), crumbs: crumbs,
        scale: o.getTransform().getLocalScale(), start: 0, eaten: false, eatStart: -1 };
    // the chunk's mesh (not keyed by the clip, so it can be moved while the clip plays)
    bar3d.chunkMesh = bar3d.chunk && bar3d.chunk.getChildrenCount() > 0 ? bar3d.chunk.getChild(0) : null;
    bar3d.crumbRest = crumbs.map(function(c) { var t = c.getTransform(); return [t.getLocalPosition(), t.getLocalRotation(), t.getLocalScale()]; });
    if (bar3d.chunkMesh) {
        var ct = bar3d.chunkMesh.getTransform();
        bar3d.chunkPos0 = ct.getLocalPosition(); bar3d.chunkRot0 = ct.getLocalRotation(); bar3d.chunkScale0 = ct.getLocalScale();
        // The two halves were cut from one mesh and share its coordinates, but the GLB has the bar body's node turned
        // 1.4 degrees and shifted 0.3 mm against the chunk's, which opens a hairline crack along the break. Seat the
        // chunk exactly on the body (its rest pose under Chunk_Pivot = the body's pose), so before the snap they read
        // as one unbroken bar; the clip's strain/snap/flip still move it from there.
        var body = findIn(o, function(x) { return x.name === "Galaxy_Bar"; });
        if (body && bar3d.chunk) {
            var pt = bar3d.chunk.getTransform(), bt = body.getTransform();
            bar3d.chunkPos0 = pt.getInvertedWorldTransform().multiplyPoint(bt.getWorldPosition());
            bar3d.chunkRot0 = pt.getWorldRotation().invert().multiply(bt.getWorldRotation());
            ct.setLocalPosition(bar3d.chunkPos0); ct.setLocalRotation(bar3d.chunkRot0);
        }
    }
    resetBar3D();
}
function resetBar3D() {
    if (!bar3d) return;
    bar3d.obj.enabled = true;   // (an AnimationPlayer on a disabled object can't be driven)
    if (bar3d.player) bar3d.player.stopClip(BAR_CLIP);
    bar3d.obj.getTransform().setLocalScale(bar3d.scale);
    if (bar3d.chunk) { bar3d.chunk.enabled = true; bar3d.chunk.getTransform().setLocalScale(vec3.one()); }
    if (bar3d.chunkMesh) {
        var ct = bar3d.chunkMesh.getTransform();
        bar3d.chunkMesh.enabled = true;
        ct.setLocalPosition(bar3d.chunkPos0); ct.setLocalRotation(bar3d.chunkRot0); ct.setLocalScale(bar3d.chunkScale0);
    }
    bar3d.eatStart = -1;
    bar3d.snapAt = -1;
    for (var i = 0; i < bar3d.crumbs.length; i++) {
        var r = bar3d.crumbRest[i], t = bar3d.crumbs[i].getTransform();
        bar3d.crumbs[i].enabled = true;
        t.setLocalPosition(r[0]); t.setLocalRotation(r[1]); t.setLocalScale(r[2]);
    }
    bar3d.eaten = false;
    bar3d.obj.enabled = false;
}
// seconds into the bar clip (it pauses while the bar waits for the mouth to open)
function clipTime() {
    if (!bar3d) return 0;
    return bar3d.player ? bar3d.player.getClipCurrentTime(BAR_CLIP) : now - bar3d.start;
}
function startBar3D() {
    if (!bar3d) return;
    resetBar3D();
    bar3d.obj.enabled = true;
    if (bar3d.player) bar3d.player.playClipAt(BAR_CLIP, 0);
    bar3d.start = now;
}
// The chunk: from the snap (CHUNK_SNAP into the clip) it plays the GLB's own break - its flip, its path, its shrink -
// but its path is blended toward the mouth (chunkEatPoint) over CHUNK_TRAVEL, so it ends exactly there; the bite then
// shrinks it away.
var CHUNK_SNAP = 1.92, CHUNK_TRAVEL = 1.4, CHUNK_EAT_DUR = 0.35;
var CHUNK_CENTER = new vec3(0.066, -0.0003, -0.0022);   // centre of the chunk's geometry, in its mesh space
function eatChunk() {
    if (!bar3d || bar3d.eaten) return;
    bar3d.eaten = true;
    bar3d.eatStart = now;
    for (var i = 0; i < bar3d.crumbs.length; i++) bar3d.crumbs[i].enabled = false;
}
// has the chunk reached the mouth (and sat there a moment)?
function chunkArrived() { return !!bar3d && bar3d.snapAt >= 0 && now - bar3d.snapAt >= CHUNK_TRAVEL + 0.4; }
// runs after the animation update, so it can steer the clip's chunk
function updateChunk() {
    if (!bar3d || !bar3d.obj.enabled || !bar3d.chunkMesh || !bar3d.chunkMesh.enabled) return;
    if (bar3d.snapAt < 0 && clipTime() < CHUNK_SNAP && bar3d.eatStart < 0) return;
    if (bar3d.snapAt < 0) bar3d.snapAt = now;
    var tr = bar3d.chunkMesh.getTransform();
    var hb = script.headBinding.getTransform();
    // where the GLB has the chunk this frame (the mesh itself isn't keyed, so put it back first), in head space
    tr.setLocalPosition(bar3d.chunkPos0);
    var glb = hb.getInvertedWorldTransform().multiplyPoint(tr.getWorldTransform().multiplyPoint(CHUNK_CENTER));
    var p = Ease.inOutSine(Math.min(1, (now - bar3d.snapAt) / CHUNK_TRAVEL));
    var target = hb.getWorldTransform().multiplyPoint(vec3.lerp(glb, script.chunkEatPoint, p));
    var k = 1;
    if (bar3d.eatStart >= 0) k = 1 - Ease.inCubic(Math.min(1, (now - bar3d.eatStart) / CHUNK_EAT_DUR));
    tr.setLocalScale(bar3d.chunkScale0.uniformScale(Math.max(0.001, k)));
    // shift the mesh so its centre sits on the target (its origin isn't at its centre)
    tr.setWorldPosition(tr.getWorldPosition().add(target.sub(tr.getWorldTransform().multiplyPoint(CHUNK_CENTER))));
    if (k <= 0.001) bar3d.chunkMesh.enabled = false;
}
function hideBar3D(dur, delay) {
    if (!bar3d) return;
    var o = bar3d.obj, s0 = bar3d.scale;
    tween(dur, function(p) { o.getTransform().setLocalScale(s0.uniformScale(Math.max(0.001, 1 - p))); }, Ease.inCubic, delay,
        function() { o.enabled = false; });
}

// ---------- 3D headband ----------
// One 3D headband does both jobs: it floats over the chest (where the tap hint points) while waiting for the
// tap, then glides up onto the head. hb3.m blends the two poses (0 = floating, 1 = on the head); the head
// occluder hides whatever is behind the head once it is there.
var hb3 = { on: false, m: 0, pop: 0 };
var D2R = Math.PI / 180;
// debug: old 2D image (left), 3D band (middle), 3D band with the original lit material (right), same scale
var CMP_DX_2D = -0.70, CMP_DX_3D = -0.03, CMP_DX_OLD = 0.62, CMP_SCALE = 0.55;
var hbCmp = null;   // the right-hand copy (editor comparison only)
function compareHB() { return script.debugCompareHeadband && global.deviceInfoSystem.isEditor(); }
// Floating pose fitted to the old headband image (scratchpad hbfit: silhouette + button/logo match):
// the mesh's rotation in camera space, the mesh point that sits at FIT_UV of the image, and the size of one
// mesh unit as a fraction of the image width.
var FIT_ROT = new quat(0.242225, 0.810024, 0.371462, -0.383672);
var FIT_CENTER = new vec3(-0.000134, -0.152095, 0.039691);
var FIT_UV = new vec2(0.4993, 0.4865);
var FIT_UNIT = 3.4526;
var hbRig = null;   // fixed relations between Headband 3D and its mesh (measured once)
var hbHome = null;  // the on-head pose: Headband 3D's transform as placed in the Scene panel (read at start)
var hbOcc;          // the head occluder under the head binding (found once)
function headOccluder() {
    if (hbOcc === undefined) {
        hbOcc = null;
        var hb = script.headBinding;
        for (var i = 0; i < hb.getChildrenCount(); i++) if (hb.getChild(i).name === "Face Occluder") hbOcc = hb.getChild(i);
    }
    return hbOcc;
}

// The band's soft contact edge needs the head's depth: a copy of the Face Occluder drawn only by the Head Depth
// Camera (GalaxyHeadDepth). It is made here at start rather than kept in the scene, so the striped helper never
// clutters the Scene panel; it follows any change to the Face Occluder's mesh or transform.
function makeHeadDepth() {
    var occ = headOccluder();
    if (!occ || !script.headDepthMat || !script.headDepthCam) return;
    var src = occ.getComponent("Component.RenderMeshVisual"), st = occ.getTransform();
    var so = global.scene.createSceneObject("Face Occluder Depth");
    so.setParent(script.headBinding);
    var t = so.getTransform();
    t.setLocalPosition(st.getLocalPosition());
    t.setLocalRotation(st.getLocalRotation());
    t.setLocalScale(st.getLocalScale());
    var rmv = so.createComponent("Component.RenderMeshVisual");
    rmv.mesh = src.mesh;
    rmv.mainMaterial = script.headDepthMat;
    so.layer = script.headDepthCam.renderLayer;
}

function update3DHeadband() {
    var obj = script.headband3D;
    if (!obj) return;
    // the head occluder only works once the band is on the head: while it floats (and flies up in front of the
    // face) nothing may hide it
    var occ = headOccluder();
    if (occ) { var occOn = hb3.on && hb3.m > 0.85; if (occ.enabled !== occOn) occ.enabled = occOn; }
    // the band's soft shadow on the user (GalaxyPersonShadow samples the band's silhouette from the hidden
    // Headband Shadow Camera)
    var pe = E.person;
    if (pe && pe.mat) {
        var pp = pe.mat.mainPass;
        // only once the band is on the head: it fades in over the last moment of the landing
        pp.shadowAmount = hb3.on ? script.headbandShadow * Math.max(0, Math.min(1, (hb3.m - 0.8) / 0.2)) : 0;
        pp.shadowDrop = 0.003;   // a thin contact shadow right under the band
        pp.shadowSoft = 0.004;
    }
    if (!hb3.on) { if (obj.enabled) obj.enabled = false; if (hbCmp) hbCmp.enabled = false; return; }
    if (!obj.enabled) obj.enabled = true;
    var tr = obj.getTransform();
    if (!hbRig) {
        var meshT = obj.getChild(0).getChild(0).getTransform();
        hbRig = {
            relInv: tr.getWorldRotation().invert().multiply(meshT.getWorldRotation()).invert(),
            meshScale: meshT.getWorldScale().x / tr.getWorldScale().x,
            cLocal: tr.getInvertedWorldTransform().multiplyPoint(meshT.getWorldTransform().multiplyPoint(FIT_CENTER))
        };
    }
    var hbT = script.headBinding.getTransform();
    // on the head
    // (where the Headband 3D object was placed in the Scene panel)
    var headPos = hbT.getWorldTransform().multiplyPoint(hbHome.pos);
    var headRot = hbT.getWorldRotation().multiply(hbHome.rot);
    var headScale = hbT.getWorldScale().x * hbHome.scale;
    // floating exactly where (and as) the old headband image was, swaying gently
    var m = hb3.m;
    var pos = headPos, rot = headRot, sc = headScale;
    if (m < 1) {
        var cam = script.perspCam, camT = cam.getSceneObject().getTransform();
        var camRot = camT.getWorldRotation(), camPos = camT.getWorldPosition();
        var fp = floatPose(compareHB() ? CMP_DX_3D - CMP_DX_2D : 0);
        var floatPos = fp.pos, floatRot = fp.rot, floatScale = fp.sc;
        // the trip up stays in front of the face: rise towards the camera, pass over the top of the head, then drop on
        var up = camRot.multiplyVec3(vec3.up());
        var toCam = camPos.sub(headPos).normalize();
        var p1 = floatPos.add(up.uniformScale(14)).add(toCam.uniformScale(16));
        var p2 = headPos.add(up.uniformScale(20)).add(toCam.uniformScale(7));
        var u = 1 - m;
        pos = floatPos.uniformScale(u * u * u)
            .add(p1.uniformScale(3 * u * u * m))
            .add(p2.uniformScale(3 * u * m * m))
            .add(headPos.uniformScale(m * m * m));
        var r = Math.min(1, m / 0.7);
        rot = quat.slerp(floatRot, headRot, r * r * (3 - 2 * r));   // already in its worn angle before it drops on
        sc = lerp(floatScale, headScale, Math.min(1, m / 0.6));
    }
    tr.setWorldPosition(pos);
    tr.setWorldRotation(rot);
    tr.setWorldScale(vec3.one().uniformScale(Math.max(0.001, sc * hb3.pop)));
    // on the head the band fades softly into the head instead of being cut (GalaxyHeadbandContact reads the head's
    // depth from the Head Depth Camera); while it floats nothing hides it
    if (script.headbandContactMat) {
        var bandPass = obj.getChild(0).getChild(0).getComponent("Component.RenderMeshVisual").mainPass;
        bandPass.contactOn = hb3.m > 0.85 ? 1 : 0;
    }
    // editor comparison: a copy with the original lit material floats on the right
    if (compareHB() && script.headbandOldMat) {
        if (!hbCmp) {
            hbCmp = obj.getParent().copyWholeHierarchy(obj);
            hbCmp.getChild(0).getChild(0).getComponent("Component.RenderMeshVisual").mainMaterial = script.headbandOldMat;
        }
        hbCmp.enabled = hb3.m === 0;
        if (hbCmp.enabled) {
            var cp = floatPose(CMP_DX_OLD - CMP_DX_2D), ct = hbCmp.getTransform();
            ct.setWorldPosition(cp.pos);
            ct.setWorldRotation(cp.rot);
            ct.setWorldScale(vec3.one().uniformScale(Math.max(0.001, cp.sc * hb3.pop)));
        }
    }
}

// Floating pose: exactly where (and as) the old headband image is on screen, shifted dx (screen units) sideways.
function floatPose(dx) {
    var cam = script.perspCam, camT = cam.getSceneObject().getTransform();
    var camRot = camT.getWorldRotation(), camPos = camT.getWorldPosition();
    var hbT = script.headBinding.getTransform();
    // follow the old image's on-screen rect exactly (slide-in and bob included)
    var st = E.headband_float.st.anchors;
    var rc = st.getCenter(), rs = st.getSize();
    rc = new vec2(rc.x + dx, rc.y);
    var sx = rc.x + (FIT_UV.x * 2 - 1) * rs.x / 2, sy = rc.y - (FIT_UV.y * 2 - 1) * rs.y / 2;
    var depth = camPos.distance(hbT.getWorldPosition()) - 8;
    var centerW = cam.screenSpaceToWorldSpace(new vec2((sx + 1) / 2, (1 - sy) / 2), depth);
    var visW = 2 * depth * Math.tan(cam.fov / 2) * aspect;
    var sc = FIT_UNIT * (rs.x / 2) * visW / hbRig.meshScale;
    var sway = quat.angleAxis(0.08 * Math.sin(now * 1.1), vec3.up());
    // seen along the ray to it (not the camera axis), so it looks like the image wherever it sits on screen
    var camFwd = camRot.multiplyVec3(vec3.forward()).uniformScale(-1);
    var toBand = quat.rotationFromTo(camFwd, centerW.sub(camPos).normalize());
    var rot = toBand.multiply(camRot).multiply(sway).multiply(FIT_ROT).multiply(hbRig.relInv);
    return { pos: centerW.sub(rot.multiplyVec3(hbRig.cLocal.uniformScale(sc))), rot: rot, sc: sc };
}

function putOnHeadband() {
    state = "flying";
    log("headband on");
    var hf = E.headband_float;
    fade("prompt_headband", 0, 0.3, 0);
    fade("tap_hand", 0, 0.2, 0);
    wait(0.3, function() { setAll("prompt_headband", { pulse: 0 }); setAll("tap_hand", { pulse: 0 }); });
    claim(hf, null);
    fade("headband_float", 0, 0.4, 0);   // its glow fades as it lifts off
    // the floating 3D headband glides up (with a little arc) and settles onto the head
    hb3.pop = 1;
    tween(0.85, function(p) { hb3.m = p; }, Ease.inOutSine);
    // the band is on: now the chocolate pours over the office and the song comes in; "time for me" shows mid-pour
    wait(0.85, silkIn);
    wait(0.85 + script.pourDuration * 0.45, function() {
        state = "timeForMe";
        slideIn("prompt_time_for_me", 0, -0.03, 0.5, 0, 0.7);
        wait(0.6, function() { setAll("prompt_time_for_me", { pulse: 0.03 }); });
        wait(script.timeForMeHold, finale);
    });
}

function finale() {
    state = "finale";
    log("finale");
    // 8: full silk, pack and tagline
    fade("prompt_time_for_me", 0, 0.35, 0);
    var cb = E.silk_choc_bg;   // the satin sheen brightens for the finale
    tween(1.2, function(p) { cb.sparkle = lerp(SHADER.silk_choc_bg.rest, SHADER.silk_choc_bg.finale, p); }, Ease.inOutSine, 0.1);
    slideIn("pack", -0.7, 0, 0.8, 0.4);
    slideIn("tagline_3ishi", 0, 0, 0.6, 0.8, 0.75);
    slideIn("tagline_3ishi_glow", 0, 0, 0.6, 0.8, 0.75);
    slideIn("tagline_matamtha", 0, 0, 0.6, 1.1, 0.75);
    slideIn("tagline_matamtha_glow", 0, 0, 0.6, 1.1, 0.75);
    wait(1.8, function() {
        setAll("pack", { bob: 0.006, bobSpeed: 1.4 });
    });
    wait(1.4 + script.restartDelay, function() {
        state = "end";
        if (global.EnableRestart) global.EnableRestart();
    });
}

function isFakeMouth() {
    return script.debugFakeMouth && global.deviceInfoSystem.isEditor();
}

// ---------- events ----------
var started = false;
var NAMES = ["office_bg", "silk_choc_bg", "top_gradient", "top_gradient_over", "silk_bottom", "person", "logo",
    "card_people_dqiqa", "card2_yalla", "card2_latansa", "card2_wenik", "card2_raddi",
    "prompt_open_mouth", "prompt_take_bite", "bar_full", "bar_bitten",
    "prompt_headband", "headband_float", "tap_hand", "headband_on", "prompt_time_for_me",
    "pack", "tagline_3ishi", "tagline_3ishi_glow", "tagline_matamtha", "tagline_matamtha_glow"];


script.createEvent("OnStartEvent").bind(function() {
    if (script.headband3D) {
        // where the band was placed on the head in the Scene panel, relative to the head binding (it may sit
        // inside other objects, as long as they are under the head binding)
        var ht = script.headband3D.getTransform(), bt = script.headBinding.getTransform();
        var under = false;
        for (var p = script.headband3D.getParent(); p; p = p.getParent()) if (p === script.headBinding) under = true;
        if (!under) print("GalaxyController: put 'Headband 3D' under '" + script.headBinding.name + "' in the Scene panel, or it can't sit on the head");
        hbHome = {
            pos: bt.getInvertedWorldTransform().multiplyPoint(ht.getWorldPosition()),
            rot: bt.getWorldRotation().invert().multiply(ht.getWorldRotation()),
            scale: ht.getWorldScale().x / bt.getWorldScale().x
        };
    }
    makeHeadDepth();
    initBar3D();
    initMouth();
    // the soft-contact material reads a render target, which the Scene panel can't draw, so the scene keeps the plain
    // band material (visible while placing it) and the lens swaps this one in
    if (script.headband3D && script.headbandContactMat)
        script.headband3D.getChild(0).getChild(0).getComponent("Component.RenderMeshVisual").mainMaterial = script.headbandContactMat;
    for (var i = 0; i < NAMES.length; i++) initElement(NAMES[i]);
    // the line after the headband: one of the client's three options
    var tfm = E.prompt_time_for_me, opts = script.timeForMeTextures;
    if (tfm && tfm.mat && opts && opts.length > 0) tfm.mat.mainPass.baseTex = opts[Math.max(0, Math.min(opts.length - 1, script.timeForMeOption))];
    if (E.headband_float) {
        // the old headband image's slot: its glow stays (the 3D headband floats in front of it); in the
        // editor comparison mode it shows the old image itself, beside the 3D one
        var hfe = E.headband_float;
        if (script.headbandGlow && !compareHB()) {
            hfe.img.mainMaterial = script.headbandGlow.clone();
            hfe.mat = hfe.img.mainMaterial;
        } else hfe.hidden = true;
    }
    if (script.officeLoop) officeVol = script.officeLoop.volume;
    if (script.music) musicVol = script.music.volume;
    aspect = script.orthoCam.aspect;
    started = true;
    startStory();
    if (script.debugSkipToSilk && global.deviceInfoSystem.isEditor()) { tweens = []; calmDown(); }
});

script.createEvent("UpdateEvent").bind(function() {
    if (!started) return;
    now += getDeltaTime();
    var asp = script.orthoCam.aspect;
    if (Math.abs(asp - aspect) > 0.001) { aspect = asp; layoutAll(); }
    tickTweens();
    updateMouth();
    tryBite();
    update3DHeadband();
    vibrateCards();
    faceVis = lerp(faceVis, faceVisible ? 1 : 0, Math.min(1, getDeltaTime() * 10));
    for (var k in E) {
        var e = E[k];
        if (e.follow) { if (faceVisible) updateFollow(e); placeFollow(e); }
        applyElement(e);
    }
});

script.createEvent("LateUpdateEvent").bind(function() { if (started) updateChunk(); });
script.createEvent("FaceFoundEvent").bind(function() { faceVisible = true; });
script.createEvent("FaceLostEvent").bind(function() { faceVisible = false; });
script.createEvent("MouthOpenedEvent").bind(function() { if (!script.mouthFaceMesh) onMouthOpened(); });
script.createEvent("MouthClosedEvent").bind(function() { if (!script.mouthFaceMesh) onMouthClosed(); });
script.createEvent("TouchStartEvent").bind(function(e) { onTap(e.getTouchPosition()); });

script.reset = function() { mouthOpen = false; startStory(); };
script.getState = function() { return state; };
