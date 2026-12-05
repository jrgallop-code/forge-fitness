const ex = (id, sets, reps) => ({ id, sets, reps });
const day = (name, exercises) => ({ name, exercises });
const rotate = (items, amount) => items.map((_, index) => items[(index + amount) % items.length]);

const push = ["barbell-bench-press", "incline-dumbbell-press", "machine-chest-press", "dumbbell-shoulder-press", "lateral-raise", "tricep-pushdown"];
const pull = ["pull-up", "barbell-row", "lat-pulldown", "chest-supported-row", "face-pull", "dumbbell-curl"];
const legs = ["back-squat", "romanian-deadlift", "leg-press", "bulgarian-split-squat", "leg-curl", "standing-calf-raise"];
const athletic = ["goblet-squat", "dumbbell-bench-press", "single-arm-dumbbell-row", "lunge", "overhead-press", "hanging-knee-raise"];
const upper = ["incline-barbell-press", "seated-cable-row", "dumbbell-shoulder-press", "lat-pulldown", "cable-fly", "hammer-curl"];
const lower = ["front-squat", "romanian-deadlift", "hip-thrust", "leg-extension", "seated-leg-curl", "seated-calf-raise"];
const chestBack = ["barbell-bench-press", "pull-up", "incline-dumbbell-press", "barbell-row", "cable-fly", "seated-cable-row"];
const shouldersArms = ["overhead-press", "lateral-raise", "reverse-pec-deck", "barbell-curl", "close-grip-bench-press", "tricep-pushdown"];

function prescriptions(ids, variant, baseSets = 3) {
    const repSchemes = ["5-8", "6-10", "8-10", "8-12", "10-12", "10-15", "12-15", "8-15", "12-20", "6-12", "10-20"];
    return rotate(ids, variant % ids.length).map((id, index) => ex(
        id,
        index < 2 ? baseSets + 1 : baseSets,
        repSchemes[(variant + index) % repSchemes.length]
    ));
}

function buildDays(profile, variant) {
    if (profile.structure === "ppl") {
        const cycle = [
            day("Day 1 - Push", prescriptions(push, variant)),
            day("Day 2 - Pull", prescriptions(pull, variant + 1)),
            day("Day 3 - Legs", prescriptions(legs, variant + 2)),
            day("Day 4 - Upper Detail", prescriptions(upper, variant + 3)),
            day("Day 5 - Lower and Core", prescriptions(lower, variant + 4))
        ];
        return cycle.slice(0, profile.days);
    }
    if (profile.structure === "classic") {
        const cycle = [
            day("Day 1 - Chest and Back", prescriptions(chestBack, variant, 3)),
            day("Day 2 - Legs", prescriptions(legs, variant + 1, 3)),
            day("Day 3 - Shoulders and Arms", prescriptions(shouldersArms, variant + 2, 3)),
            day("Day 4 - Back and Chest Detail", prescriptions([...pull.slice(0, 4), "pec-deck", "cable-lat-pullover"], variant + 3, 3)),
            day("Day 5 - Legs and Arms", prescriptions([...lower.slice(0, 4), "dumbbell-curl", "overhead-tricep-extension"], variant + 4, 3))
        ];
        return cycle.slice(0, profile.days);
    }
    const cycle = [
        day("Day 1 - Athletic Full Body", prescriptions(athletic, variant, 3)),
        day("Day 2 - Upper Body", prescriptions(upper, variant + 1, 3)),
        day("Day 3 - Lower Body", prescriptions(lower, variant + 2, 3)),
        day("Day 4 - Strength and Definition", prescriptions([...chestBack.slice(0, 3), ...shouldersArms.slice(0, 3)], variant + 3, 3)),
        day("Day 5 - Total-Body Conditioning", prescriptions([...athletic.slice(2), "push-up", "pull-up"], variant + 4, 2))
    ];
    return cycle.slice(0, profile.days);
}

const profiles = [
    ["fight-club-lean-definition", "Underground Fighter Definition", 4, "athletic", "Brad Pitt's Fight Club physique", "Movie Inspired", "https://www.gq-magazine.co.uk/fitness/article/brad-pitt-fight-club-workout"],
    ["bronze-age-warrior-mass", "Bronze Age Warrior Mass", 5, "classic", "Brad Pitt's Troy transformation", "Movie Inspired", "https://superherojacked.com/2017/02/06/brad-pitt-workout/"],
    ["philadelphia-boxer-conditioning", "Philadelphia Boxer Conditioning", 5, "athletic", "Sylvester Stallone's Rocky training style", "Movie Inspired", "https://www.muscleandstrength.com/workouts/sylvester-stallone-workout"],
    ["jungle-veteran-strength", "Jungle Veteran Strength", 4, "classic", "Sylvester Stallone's Rambo-era physique", "Movie Inspired", "https://www.muscleandstrength.com/workouts/sylvester-stallone-workout"],
    ["metropolis-hero-mass", "Metropolis Hero Mass", 5, "ppl", "Henry Cavill's Superman physique", "Movie Inspired", "https://www.muscleandstrength.com/workouts/henry-cavill-workout"],
    ["monster-slayer-athletic", "Monster Slayer Athletic", 4, "athletic", "Henry Cavill's Witcher preparation", "Movie Inspired", "https://www.menshealth.com/fitness/a30334616/henry-cavill-witcher-workout/"],
    ["first-avenger-build", "First Avenger Build", 5, "ppl", "Chris Evans' Captain America transformation", "Movie Inspired", "https://www.muscleandstrength.com/workouts/chris-evans-workout"],
    ["mercenary-hero-muscle", "Mercenary Hero Muscle", 4, "ppl", "Ryan Reynolds' Deadpool physique", "Movie Inspired", "https://www.muscleandstrength.com/workouts/ryan-reynolds-deadpool-inspired-workout"],
    ["galactic-titan-mass", "Galactic Titan Mass", 5, "classic", "Dave Bautista's Drax physique", "Movie Inspired", "https://www.muscleandstrength.com/workouts/dave-bautista-workout"],
    ["star-lord-athletic-muscle", "Star-Lord Athletic Muscle", 4, "athletic", "Chris Pratt's Guardians transformation", "Movie Inspired", "https://www.muscleandstrength.com/workouts/chris-pratt-workout-program"],
    ["road-house-fighter", "Road House Fighter", 5, "athletic", "Jake Gyllenhaal's Road House training", "Trainer Documented", "https://www.menshealth.com/fitness/a60175455/jake-gyllenhaal-workout-road-house/"],
    ["southpaw-boxing-strength", "Southpaw Boxing Strength", 5, "athletic", "Jake Gyllenhaal's Southpaw transformation", "Movie Inspired", "https://www.mensjournal.com/health-fitness/jake-gyllenhaals-southpaw-workout"],
    ["mma-warrior-build", "MMA Warrior Build", 5, "athletic", "Tom Hardy's Warrior physique", "Movie Inspired", "https://www.menshealth.com/uk/building-muscle/a755820/tom-hardy-warrior-workout/"],
    ["masked-villain-strength", "Masked Villain Strength", 4, "classic", "Tom Hardy's Bane physique", "Movie Inspired", "https://www.menshealth.com/uk/building-muscle/a748430/tom-hardy-bane-workout/"],
    ["secret-agent-athletic", "Secret Agent Athletic", 4, "athletic", "Daniel Craig's James Bond conditioning", "Movie Inspired", "https://www.menshealth.com/uk/building-muscle/a37854875/daniel-craig-workout/"],
    ["reacher-power-build", "Military Investigator Power", 5, "ppl", "Alan Ritchson's Reacher physique", "Celebrity Inspired", "https://www.menshealth.com/fitness/a38667785/alan-ritchson-reacher-workout/"],
    ["jungle-lord-athletic", "Jungle Lord Athletic", 5, "athletic", "Alexander Skarsgard's Tarzan transformation", "Movie Inspired", "https://www.menshealth.com/fitness/a19541486/alexander-skarsgard-tarzan-workout/"],
    ["cosmic-king-muscle", "Cosmic King Muscle", 4, "ppl", "Kumail Nanjiani's Eternals transformation", "Movie Inspired", "https://www.menshealth.com/fitness/a30146461/kumail-nanjiani-workout/"],
    ["martial-arts-hero-strength", "Martial-Arts Hero Strength", 4, "athletic", "Simu Liu's Shang-Chi preparation", "Movie Inspired", "https://www.menshealth.com/fitness/a37431937/simu-liu-shang-chi-workout/"],
    ["beast-back-specialization", "Beast Back Specialization", 4, "ppl", "James McAvoy's Glass back training", "Trainer Documented", "https://www.menshealth.com/fitness/a27113748/james-mcavoy-beast-workout/"],
    ["cosmic-captain-strength", "Cosmic Captain Strength", 4, "athletic", "Brie Larson's Captain Marvel preparation", "Celebrity Inspired", "https://www.menshealth.com/fitness/a35730977/brie-larson-workout/"],
    ["amazon-warrior-conditioning", "Amazon Warrior Conditioning", 4, "athletic", "Gal Gadot's Wonder Woman preparation", "Movie Inspired", "https://www.muscleandfitness.com/workouts/workout-routines/gal-gadots-wonder-woman-workout/"],
    ["mighty-heroine-strength", "Mighty Heroine Strength", 4, "ppl", "Natalie Portman's Thor transformation", "Movie Inspired", "https://www.womenshealthmag.com/fitness/a40552927/natalie-portman-thor-workout/"],
    ["widow-combat-athletic", "Widow Combat Athletic", 4, "athletic", "Florence Pugh's Black Widow preparation", "Movie Inspired", "https://www.womenshealthmag.com/uk/fitness/a37002376/florence-pugh-workout/"],
    ["assassin-strength-conditioning", "Assassin Strength and Conditioning", 4, "athletic", "Halle Berry's John Wick preparation", "Celebrity Inspired", "https://www.menshealth.com/fitness/a28654515/halle-berry-john-wick-workout/"],
    ["vampire-hunter-athletic", "Vampire Hunter Athletic", 4, "athletic", "Jessica Biel's Blade: Trinity physique", "Movie Inspired", "https://www.muscleandfitness.com/athletes-celebrities/girls/jessica-biel-workout/"],
    ["comic-vigilante-strength", "Comic Vigilante Strength", 4, "ppl", "Jennifer Garner's Elektra preparation", "Movie Inspired", "https://www.womenshealthmag.com/fitness/a60032535/jennifer-garner-elektra-workout/"],
    ["wakandan-queen-strength", "Wakandan Queen Strength", 4, "athletic", "Angela Bassett's Black Panther conditioning", "Celebrity Inspired", "https://www.menshealth.com/fitness/a42760388/angela-bassett-workout/"],
    ["boxing-corner-athletic", "Boxing Corner Athletic", 4, "athletic", "Tessa Thompson's Creed training", "Movie Inspired", "https://www.menshealth.com/fitness/a19536009/tessa-thompson-creed-workout/"],
    ["galactic-warrior-conditioning", "Galactic Warrior Conditioning", 4, "athletic", "Daisy Ridley's Star Wars preparation", "Movie Inspired", "https://www.elle.com/uk/beauty/body-and-physical-health/a26826/daisy-ridley-workout/"],
    ["four-time-olympia-volume", "Four-Time Olympia Volume", 5, "classic", "Jay Cutler's high-volume bodybuilding style", "Bodybuilder Inspired", "https://www.muscleandstrength.com/articles/jay-cutler-workout-routine"],
    ["seven-time-physique-detail", "Seven-Time Physique Detail", 5, "ppl", "Phil Heath's detail-focused training", "Bodybuilder Inspired", "https://www.muscleandfitness.com/athletes-celebrities/pro-tips/phil-heaths-mr-olympia-training-routine/"],
    ["eight-time-symmetry-split", "Eight-Time Symmetry Split", 5, "classic", "Lee Haney's stimulate-don't-annihilate approach", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/lee-haney-workout/"],
    ["aesthetic-golden-proportions", "Aesthetic Golden Proportions", 4, "classic", "Frank Zane's symmetry-focused training", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/frank-zanes-workout-routine/"],
    ["myth-era-mass", "Myth Era Mass", 5, "classic", "Sergio Oliva's classic mass-building style", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/sergio-oliva-workout/"],
    ["heavy-duty-rotation", "Heavy Duty Rotation", 3, "classic", "Mike Mentzer's Heavy Duty principles", "Documented Method", "https://www.muscleandstrength.com/workouts/mike-mentzer-heavy-duty-workout"],
    ["quad-legend-specialization", "Quad Legend Specialization", 4, "classic", "Tom Platz's leg-training style", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/tom-platz-leg-workout/"],
    ["hulking-classic-mass", "Hulking Classic Mass", 5, "classic", "Lou Ferrigno's bodybuilding style", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/lou-ferrigno-workout/"],
    ["sardinian-power-physique", "Sardinian Power Physique", 4, "classic", "Franco Columbu's power-bodybuilding approach", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/franco-columbu-workout/"],
    ["silver-era-powerbuilding", "Silver Era Powerbuilding", 3, "classic", "Reg Park's foundational strength style", "Bodybuilder Inspired", "https://www.muscleandstrength.com/workouts/reg-park-5x5-workout"],
    ["blade-consistency-split", "Blade Consistency Split", 5, "ppl", "Dexter Jackson's longevity-focused bodybuilding", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/dexter-jackson-workout/"],
    ["predator-back-detail", "Predator Back Detail", 5, "ppl", "Kai Greene's back and physique training style", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/kai-greene-back-workout/"],
    ["sultan-symmetry-split", "Sultan of Symmetry Split", 5, "classic", "Flex Wheeler's symmetry-focused training", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/flex-wheeler-workout/"],
    ["classic-stage-detail", "Classic Stage Detail", 5, "classic", "Shawn Ray's balanced competition physique", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/shawn-ray-workout/"],
    ["fullness-and-density", "Fullness and Density", 5, "ppl", "Kevin Levrone's power-building style", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/kevin-levrone-workout/"],
    ["dragon-slayer-arms", "Dragon Slayer Arms", 4, "classic", "Lee Priest's arm-focused training style", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/lee-priest-arm-workout/"],
    ["grainy-hardness-split", "Grainy Hardness Split", 5, "classic", "Branch Warren's high-effort bodybuilding style", "Bodybuilder Inspired", "https://www.muscleandfitness.com/flexonline/training/branch-warren-workout/"],
    ["king-snake-mass", "King Snake Mass", 5, "ppl", "Steve Kuclo's mass-building training", "Bodybuilder Inspired", "https://www.muscleandstrength.com/workouts/steve-kuclo-inspired-workout"],
    ["mountain-dog-hypertrophy", "Mountain Dog Hypertrophy", 5, "ppl", "John Meadows' Mountain Dog principles", "Documented Method", "https://www.muscleandstrength.com/workouts/mountain-dog-ppl-workout"],
    ["physical-culture-foundation", "Physical Culture Foundation", 3, "classic", "Eugen Sandow's early physical-culture methods", "Bodybuilder Inspired", "https://www.muscleandstrength.com/workouts/eugen-sandow-workout"],
];

const programIntros = {
  "fight-club-lean-definition": "Strip away the distractions and train with the gritty focus of an underground fighter.",
  "bronze-age-warrior-mass": "Bring the imposing proportions of a mythical warrior into your training ambitions.",
  "philadelphia-boxer-conditioning": "Bring the spirit of the Philadelphia boxing gym to a week of athletic resistance training.",
  "jungle-veteran-strength": "Train with the rugged determination of a jungle veteran, building strength rather than rehearsing cinematic stunts.",
  "metropolis-hero-mass": "Build your own heroic silhouette with a week devoted to muscular size and balanced development.",
  "monster-slayer-athletic": "Forge strength for your next adventure, with confident movement and a capable upper and lower body.",
  "first-avenger-build": "Chase the classic superhero silhouette: powerful shoulders, a substantial torso and strong legs.",
  "mercenary-hero-muscle": "Bring a little irreverent energy to a serious muscle-building routine.",
  "galactic-titan-mass": "Train for a commanding presence with a classic bodybuilding approach.",
  "star-lord-athletic-muscle": "Build an athletic physique with a little intergalactic swagger.",
  "road-house-fighter": "Channel the discipline of a screen fighter into a demanding but scalable fitness week.",
  "southpaw-boxing-strength": "Approach training with the resolve of a southpaw preparing for the next round, without mistaking lifting for boxing practice.",
  "mma-warrior-build": "Train with a fighter's determination while focusing on gym-based strength and muscle development.",
  "masked-villain-strength": "Build a formidable silhouette with classic bodybuilding fundamentals.",
  "secret-agent-athletic": "Train with the composed confidence of a secret agent.",
  "reacher-power-build": "Build toward the broad, powerful look associated with an action-hero investigator.",
  "jungle-lord-athletic": "Take inspiration from the strength and agility of a jungle adventurer.",
  "cosmic-king-muscle": "Make your muscle-building journey feel like a heroic transformation.",
  "martial-arts-hero-strength": "Bring the precision and discipline of a martial-arts hero to your resistance training.",
  "beast-back-specialization": "Give back development a clear place in your week, with pull-ups, rows and pulldowns alongside balanced training.",
  "cosmic-captain-strength": "Build your own superhero strength from the ground up.",
  "amazon-warrior-conditioning": "Train like a warrior in spirit: purposeful, consistent and willing to build strength gradually.",
  "mighty-heroine-strength": "Put powerful shoulders and arms on your training wishlist without neglecting the rest of your body.",
  "widow-combat-athletic": "Bring the focused determination of an action heroine to the gym.",
  "assassin-strength-conditioning": "Move with purpose and train with precision, drawing inspiration from action-film preparation.",
  "vampire-hunter-athletic": "Build a strong, athletic silhouette with the energy of a supernatural action hero.",
  "comic-vigilante-strength": "Channel the confidence of a comic-book vigilante into a balanced muscle-building routine.",
  "wakandan-queen-strength": "Train with regal confidence and purposeful effort.",
  "boxing-corner-athletic": "Bring the energy of a boxing corner to your gym sessions, with resistance work rather than sparring instruction.",
  "galactic-warrior-conditioning": "Embark on your own strength-building adventure with a varied athletic lifting week.",
  "four-time-olympia-volume": "Embrace the volume and discipline associated with championship bodybuilding.",
  "seven-time-physique-detail": "Make the details matter, developing the physique beyond the most obvious muscle groups.",
  "eight-time-symmetry-split": "Build with balance in mind: stimulate muscle without exhausting every possible resource.",
  "aesthetic-golden-proportions": "Train for proportion rather than simply chasing the scale.",
  "myth-era-mass": "Bring the ambition of a legendary mass-building era into a practical modern program.",
  "heavy-duty-rotation": "Take inspiration from the intensity associated with Heavy Duty while following this distinct three-day Level Up split, not a strict low-volume Mentzer reconstruction.",
  "quad-legend-specialization": "Bring the commitment of legendary leg training to your lower-body session, where squats and leg presses anchor the work.",
  "hulking-classic-mass": "Build a substantial physique with old-school bodybuilding energy.",
  "sardinian-power-physique": "Combine the spirit of power bodybuilding with the craftsmanship of classic physique training.",
  "silver-era-powerbuilding": "Return to the foundations of strength and physique development, without claiming to reproduce an original 5×5 routine.",
  "blade-consistency-split": "Make consistency your greatest asset through repeatable execution and sustainable progression.",
  "predator-back-detail": "Approach your back training with deliberate focus, using rows, pull-ups and pulldowns within a balanced week.",
  "sultan-symmetry-split": "Build with the eye of a sculptor, with symmetry as your guiding ambition.",
  "classic-stage-detail": "Bring stage-inspired attention to your everyday training, giving each region of the body its due.",
  "fullness-and-density": "Pursue a fuller, more substantial physique through purposeful resistance work.",
  "dragon-slayer-arms": "Bring extra enthusiasm to arm training, with dedicated curls and triceps work on the shoulders-and-arms day.",
  "grainy-hardness-split": "Train with the grit associated with demanding bodybuilding sessions, but let controlled technique set the standard.",
  "king-snake-mass": "Put classic mass-building ambition into a modern five-day routine.",
  "mountain-dog-hypertrophy": "Bring the spirit of thoughtful, muscle-focused bodybuilding to each set, without claiming this is the original Mountain Dog protocol.",
  "physical-culture-foundation": "Rediscover the roots of physical culture through straightforward, disciplined lifting."
};

function describeProgram(profile, sessions) {
    const [id, name, days, structure, inspiration] = profile;
    const split = structure === "ppl"
        ? (days === 5 ? "Five sessions move through push, pull and legs before revisiting upper-body detail and lower-body work." : "Four sessions cover push, pull, legs and upper-body detail.")
        : structure === "classic"
            ? (days === 5 ? "Five sessions cover chest and back, legs, shoulders and arms, back and chest detail, and legs and arms." : days === 4 ? "Four sessions cover chest and back, legs, shoulders and arms, and back and chest detail." : "Three focused sessions cover chest and back, legs, and shoulders and arms.")
            : (days === 5 ? "Five sessions combine athletic full-body lifting, upper and lower training, strength and definition work, and total-body conditioning." : "Four sessions combine athletic full-body lifting, upper and lower training, and a strength and definition session.");
    const opening = sessions[0].exercises.slice(0,3).map(e => e.id.replace(/-/g, " ")).join(", ");
    const progression = structure === "athletic" ? "Intermediate trainees should scale loads to their ability and build repetitions with controlled movement before increasing difficulty." : "Intermediate and advanced lifters should progress within the prescribed rep ranges and leave enough recovery to maintain performance throughout the week.";
    return programIntros[id] + " " + split + " The opening session features " + opening + ". " + progression + " A Level Up interpretation inspired by " + inspiration + ", not the original private program.";
}

export const celebrityExpansionPlans = profiles.map((profile, index) => {
    const [id, name, days, structure, inspiration, sourceLabel, sourceUrl] = profile;
    const sessions = buildDays({ days, structure }, index);
    return {
        id,
        name,
        daysPerWeek: days,
        estimatedMinutes: days >= 5 ? "55-70" : "45-60",
        level: structure === "athletic" ? "Intermediate" : "Intermediate / Advanced",
        trainingType: structure === "athletic" ? "Hybrid" : "Hypertrophy",
        catalogueCategory: index < 30 ? "movie" : "bodybuilding",
        sourceLabel,
        sourceUrl,
        description: describeProgram(profile, sessions),
        days: sessions
    };
});
