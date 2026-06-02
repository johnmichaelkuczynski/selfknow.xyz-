import {
  db,
  speakingTopicsTable,
  speakingLecturesTable,
  speakingAssignmentsTable,
  speakingPromptsTable,
} from "@workspace/db";
import { logger } from "./logger";

interface TopicSeed {
  code: string;
  title: string;
  unitNumber: number;
  blurb: string;
  lectureTitle: string;
  body: string;
}

interface PromptSeed {
  mode: "spoken" | "written";
  prompt: string;
  targetSeconds?: number;
  rubric?: string;
  guidance?: string;
  topicCode?: string;
}

interface AssignmentSeed {
  kind: "homework" | "test" | "capstone";
  title: string;
  unitNumber: number;
  instructions: string;
  prompts: PromptSeed[];
}

const TOPICS: TopicSeed[] = [
  // ----- Unit 1 — The self you present -----
  {
    code: "1.1",
    title: "The opening self-portrait (who you say you are)",
    unitNumber: 1,
    blurb: "The first description you give of yourself is already a choice.",
    lectureTitle: "1.1 The opening self-portrait (who you say you are)",
    body: `# The opening self-portrait

Ask someone "who are you?" and what comes out first is never neutral. It is a press release. You choose what to lead with, what to bury, which words to reach for, and which facts you leave out entirely. That ordering is data.

## Listen to the order

What you say first is what you most want believed. A job title, a relationship, a value, a wound — whichever surfaces earliest tells you where you've staked your identity. What you mention last, or only when pressed, is often what you're least sure of.

## The gap is the point

Nobody describes themselves accurately; everyone describes themselves *strategically*. The interesting question is not "is this true?" but "why this version?" The distance between who you say you are and who you actually are is exactly where self-knowledge begins.

In this first reflection, don't try to be impressive. Just notice what you reach for — and what you skip.`,
  },
  {
    code: "1.2",
    title: "What you spend your days doing",
    unitNumber: 1,
    blurb: "Your calendar is more honest than your self-description.",
    lectureTitle: "1.2 What you spend your days doing",
    body: `# What you spend your days doing

People describe their priorities in one breath and spend their hours on something else entirely. Time is the most truthful budget you keep. Where it goes is what you actually value — whatever you claim.

## The audit nobody wants

If you laid your last week out hour by hour, what would it reveal? Not the highlight reel — the real distribution. Work, scrolling, caretaking, worrying, recovering. The boring middle of your life is the actual content of your life.

## Default vs. choice

Some of your hours are chosen and some are simply inherited — habits, obligations, momentum you never questioned. Knowing which is which is the difference between a life you're living and one that's happening to you.

When you answer, resist summarizing your days the way you'd put them on a résumé. Describe them the way a camera would.`,
  },
  {
    code: "1.3",
    title: "What you'd do with a free year and no constraints",
    unitNumber: 1,
    blurb: "Desire, once you strip away the excuses.",
    lectureTitle: "1.3 What you'd do with a free year and no constraints",
    body: `# A free year, no constraints

Money handled. Permission granted. Nobody watching, nobody to disappoint. A full year. What do you do with it?

## The excuses do a lot of work

Most of what we call "what I want" is actually "what I want, minus fear, minus money, minus what people would think." Remove those and one of two things happens: a clear desire steps forward, or you realize you don't actually know what you want. Both are worth knowing.

## Watch for the flinch

Notice if your answer immediately gets practical — "well, realistically…". That reflex to constrain the fantasy is itself revealing. So is an answer that's all leisure, or all achievement, or strangely small.

Let yourself answer the real question, not the safe one.`,
  },
  {
    code: "1.4",
    title: "The work that doesn't feel like work",
    unitNumber: 1,
    blurb: "Where your effort and your nature line up.",
    lectureTitle: "1.4 The work that doesn't feel like work",
    body: `# The work that doesn't feel like work

There's a kind of activity you'd do unpaid, unprompted, and lose track of time inside. Not relaxation — *effort* that doesn't drain you. It points to where your wiring and your energy agree.

## Flow is a signal, not a luxury

The thing you'd happily do at 2 a.m. without noticing the clock is rarely random. It usually sits at the meeting point of what you're good at and what feels meaningful to you. That intersection is one of the most useful things you can locate about yourself.

## Don't confuse it with what you're praised for

The work that doesn't feel like work is often *not* the thing you get the most credit for. Sometimes you've buried it because it doesn't pay, or doesn't impress. Naming it honestly can reorganize how you think about your direction.

Describe the activity itself — concretely — and what it feels like from the inside.`,
  },
  {
    code: "1.5",
    title: "What you're chasing (and whether you'll admit it)",
    unitNumber: 1,
    blurb: "Ambition, including the parts you're not proud of.",
    lectureTitle: "1.5 What you're chasing (and whether you'll admit it)",
    body: `# What you're chasing

Everyone is chasing something. Money, status, security, to be seen, to be left alone, to prove someone wrong. The polite version is easy. The honest version is harder, because some of what we want feels embarrassing to say out loud.

## Stated goals vs. real ones

The goals you list are curated for an audience. The goals that actually move you — the ones that make you check your phone, compare yourself to others, feel the sting of falling behind — are often quieter and less flattering. Both exist. The honest map includes the unflattering ones.

## The tell is the hesitation

When you describe what you want, notice where you soften it, where you add a justification, where you laugh it off. That's usually the spot where the real desire lives, slightly hidden.

Say what you're actually after — not the version that sounds noble.`,
  },
  {
    code: "1.6",
    title: "How you describe your own value",
    unitNumber: 1,
    blurb: "The currency you secretly measure your worth in.",
    lectureTitle: "1.6 How you describe your own value",
    body: `# How you describe your own value

Asked what you're worth — not your salary, your *value* — how do you answer? People locate their worth in different currencies: usefulness, achievement, being good, being smart, being needed, being kind. Whatever you reach for is your operating system.

## Conditional or unconditional

Listen for the "because." "I matter because I…" reveals a worth that has to be earned and can be lost. An answer with no "because" is rarer — and tells a different story. Neither is wrong, but they run your life very differently.

## The trap of the metric

Whatever currency you choose, you'll over-invest in it and feel hollow when it runs low. Knowing your metric lets you see why certain failures wound you far more than they should.

Answer plainly: what makes you valuable, in your own eyes?`,
  },
  {
    code: "1.7",
    title: "The story you tell about how you got here",
    unitNumber: 1,
    blurb: "The shape of your story shows what you need to believe.",
    lectureTitle: "1.7 The story you tell about how you got here",
    body: `# The story you tell about how you got here

We don't remember our lives; we narrate them. And every narration has a shape — a genre. Hero overcoming odds. Victim of circumstance. The lucky one who doesn't deserve it. The self-made builder. The shape you choose reveals what you need to be true.

## Who's the cause?

In your story, what moves the plot — your choices, other people, luck, fate, systems? Where you place the engine of causation tells you how much agency you grant yourself, and where you set down blame and credit.

## The edited-out parts

Every origin story leaves things on the cutting-room floor. The chapters you skip, the people you don't mention, the lucky breaks you downplay or the ones you inflate — the edits are as telling as the cut.

Tell the story of how you got to now. Then notice what genre it turned out to be.`,
  },

  // ----- Unit 2 — How you see the world -----
  {
    code: "2.1",
    title: "How you see the world",
    unitNumber: 2,
    blurb: "Your default lens, before any particular situation.",
    lectureTitle: "2.1 How you see the world",
    body: `# How you see the world

Before any specific event, you bring a default lens — a basic read on reality itself. Is the world mostly opportunity or mostly threat? Mostly order or mostly chaos? Abundant or scarce? You rarely choose this lens consciously, but it colors everything you perceive.

## The lens is invisible to its owner

Your worldview feels like "just how things are," not like an interpretation. That's exactly what makes it powerful. Two people walk through the same day and one collects evidence that people are kind, the other that people can't be trusted — and both are right, because both were filtering.

## Why it matters here

Naming your default lens lets you see it as a *choice of emphasis* rather than a fact. That's the first crack of light.

Describe how the world actually looks to you — not how you think it's supposed to look.`,
  },
  {
    code: "2.2",
    title: "Your place in it — central or peripheral",
    unitNumber: 2,
    blurb: "Main character, or part of the scenery?",
    lectureTitle: "2.2 Your place in it — central or peripheral",
    body: `# Your place in it

Do you experience yourself as central to your world — the main character, the one things revolve around — or as peripheral, a supporting figure in everyone else's story? Most people lean one way, and the lean shapes how they move through every room.

## Two failure modes

Feeling central can curdle into entitlement, the quiet assumption that your needs matter more. Feeling peripheral can curdle into invisibility, the assumption that you don't get a vote. Both distort. Both feel like humility or realism from the inside.

## Where do you actually sit?

Notice the gap between how important you feel and how important you'd *say* you are. Modesty is easy to perform; the felt sense underneath is the honest part.

When you answer, describe where you genuinely locate yourself — center stage, the wings, or the back of the room.`,
  },
  {
    code: "2.3",
    title: "Whether the world is friendly, hostile, or indifferent",
    unitNumber: 2,
    blurb: "The disposition you assume the universe has toward you.",
    lectureTitle: "2.3 Whether the world is friendly, hostile, or indifferent",
    body: `# Friendly, hostile, or indifferent

Underneath your worldview is a single assumption about the universe's attitude toward you: it's basically on your side, basically against you, or basically doesn't care. This is your level of basic trust, set early and rarely re-examined.

## Each one builds a different life

If the world is friendly, you take risks and ask for help easily. If it's hostile, you defend, anticipate attack, keep your guard up. If it's indifferent, you rely only on yourself and expect nothing. Each is a reasonable response to *some* evidence — and each becomes self-confirming.

## The honest version

Most people will *say* the mature thing ("it's neutral, you make your own luck") while *living* one of the other two. Watch for that split between your stated answer and how you actually behave when things go wrong.

Tell us, honestly, which one you live by.`,
  },
  {
    code: "2.4",
    title: "What you think is wrong with everyone else",
    unitNumber: 2,
    blurb: "Your critique of others is a mirror.",
    lectureTitle: "2.4 What you think is wrong with everyone else",
    body: `# What you think is wrong with everyone else

What reliably irritates you about other people? The flaw you keep noticing — the laziness, the fakeness, the neediness, the arrogance — says as much about you as about them. Our criticisms are rarely neutral observations.

## Two ways it's a mirror

Sometimes you're harshest about the trait you fear in yourself and have worked hard to suppress. Sometimes the thing that enrages you is something you'd secretly love to allow yourself. Either way, the heat of the reaction is the clue. Mild dislike is just taste; *outrage* is personal.

## The values underneath

Every criticism implies a value. "People are so flaky" prizes reliability. "People are so guarded" prizes openness. Your complaints quietly map what you hold sacred.

Be candid about what you find wrong with people — and we'll listen for what it reveals about you.`,
  },
  {
    code: "2.5",
    title: "What you think is wrong with you",
    unitNumber: 2,
    blurb: "Self-criticism — and whether it's accurate or a performance.",
    lectureTitle: "2.5 What you think is wrong with you",
    body: `# What you think is wrong with you

Now turn it inward. What do you think is wrong with you? This is delicate territory, because the answer can be three very different things wearing the same clothes: an accurate read, a cruelty you inherited, or a humility you perform to get ahead of judgment.

## Accurate, harsh, or strategic

Real self-knowledge names a genuine limitation without drama. Inherited harshness exaggerates and globalizes — "I'm just bad at everything." Strategic humility confesses a flattering flaw ("I just care too much," "I'm a perfectionist") to fish for reassurance. Listen to which register you fall into.

## The thing you'd never say

There's usually a real one underneath the presentable ones — the criticism you actually believe and rarely voice. You don't have to reach it today. But notice if you're circling it or avoiding it.

Say what you think is wrong with you, as plainly as you can manage.`,
  },
  {
    code: "2.6",
    title: "Control: how much you think you have",
    unitNumber: 2,
    blurb: "Agency versus fate — where you sit on the dial.",
    lectureTitle: "2.6 Control: how much you think you have",
    body: `# Control: how much you think you have

How much of your life do you believe you steer? Some people feel like the author of their outcomes; others feel like a passenger in conditions set by forces beyond them. Psychologists call this your locus of control, and it quietly governs how you respond to everything.

## Both ends have a cost

Believing you control everything makes you effective — and crushed by outcomes you couldn't have prevented, because surely you should have. Believing you control nothing protects you from blame — and from ever really trying. Most people are inconsistent: in charge of the wins, helpless before the losses.

## Where's your dial, really?

Not where you'd like it to be — where it actually sits when something goes wrong. Do you scan for what you could have done, or for who or what did this to you?

Describe how much control you feel you have over how your life goes.`,
  },
  {
    code: "2.7",
    title: "Luck, fate, and credit for your wins",
    unitNumber: 2,
    blurb: "How you assign blame and credit reveals your defenses.",
    lectureTitle: "2.7 Luck, fate, and credit for your wins",
    body: `# Luck, fate, and credit for your wins

When something goes right for you, who gets the credit — your effort, your talent, your luck, other people, timing? And when it goes wrong, where does the blame land? The pattern of how you assign credit and blame is one of the most revealing things about you.

## The self-serving pattern

The common default: take credit for wins ("I earned this"), assign losses to circumstance ("the market, the timing, them"). It protects the ego beautifully and corrodes self-knowledge just as well. The rarer, sometimes heavier pattern is the reverse — blaming yourself for everything, crediting luck for any success.

## What it protects

Whichever way you lean, it's doing a job: keeping you feeling competent, or keeping you safe from disappointment, or keeping you humble. Knowing the job helps you see the distortion.

Talk us through how you explain a recent win and a recent setback. The asymmetry is the lesson.`,
  },

  // ----- Unit 3 — How you relate to others -----
  {
    code: "3.1",
    title: "How you relate to people you need",
    unitNumber: 3,
    blurb: "Dependence, asking, and power that runs upward.",
    lectureTitle: "3.1 How you relate to people you need",
    body: `# How you relate to people you need

There are people you depend on — for love, money, approval, opportunity, belonging. How you handle that dependence reveals a lot. Do you ask easily, or would you rather go without than need someone? Do you cling, resent, perform, or keep score?

## Need exposes the strategy

When the power runs *toward* someone — when they have something you want — your oldest patterns surface. Some people become charming and accommodating. Some become anxious and watchful. Some preemptively withdraw so they can't be rejected. The strategy was usually set long before this relationship.

## The discomfort of owing

Notice how it feels to be in someone's debt, or to be the one who needs more. That feeling — relief, shame, irritation, tenderness — is the honest signal.

Describe how you actually are with the people you depend on.`,
  },
  {
    code: "3.2",
    title: "How you relate to people who need you",
    unitNumber: 3,
    blurb: "Caretaking, power downward, generosity versus control.",
    lectureTitle: "3.2 How you relate to people who need you",
    body: `# How you relate to people who need you

Now flip the power. How are you with the people who depend on *you* — to provide, decide, support, show up? This is where generosity and control can look identical from the outside, and only the motive tells them apart.

## Help that has strings

Some caretaking is pure. Some is a way to be needed, to feel important, to keep someone slightly indebted and therefore close. Some is control dressed as concern. None of this is necessarily villainous — but it's worth knowing which one you're running.

## Do you let them grow past you?

A real tell: how you feel when someone who needed you stops needing you. Pride? Loss? A subtle effort to keep them a little dependent? The reaction reveals whether your help was for them or for you.

Talk about how you are with the people who rely on you.`,
  },
  {
    code: "3.3",
    title: "What you want others to see",
    unitNumber: 3,
    blurb: "The image you manage, and the effort it takes.",
    lectureTitle: "3.3 What you want others to see",
    body: `# What you want others to see

Everyone curates. You have an image you'd like people to walk away with — competent, kind, smart, easygoing, dangerous, unbothered. The specific impression you work to create points straight at what you believe will make you acceptable or admired.

## The effort is the evidence

Notice *which* impression you spend energy maintaining. The thing you most want seen is often the thing you're least sure you actually possess. We rarely manage an image we already trust we have.

## The cost of the performance

Maintaining a self for others is tiring, and the gap between the managed image and the felt reality is where a lot of loneliness lives. People can love the version you present and you still feel unseen — because you made sure of it.

Describe the impression you most want to make on people. Be honest about how hard you work at it.`,
  },
  {
    code: "3.4",
    title: "What you hope they never notice",
    unitNumber: 3,
    blurb: "The hidden self, and the shame that guards it.",
    lectureTitle: "3.4 What you hope they never notice",
    body: `# What you hope they never notice

The flip side of the curated image is the thing you work to keep *out* of view. The part you're sure would cost you something — respect, love, the relationship — if it were seen clearly. This is your hidden self, and shame is its bodyguard.

## You don't have to name the deepest one

This is the most vulnerable prompt so far, and you stay in control of how far you go. Even describing the *shape* of what you hide — its category, how much energy it takes, how old it is — is real work. You set the depth.

## Hiding is expensive

The energy spent concealing is energy not spent living. And the secret often turns out to be more ordinary, more forgivable, than the fear around it. The fear is usually the bigger problem than the thing itself.

Speak about what you hope people never notice about you — to whatever depth you choose.`,
  },
  {
    code: "3.5",
    title: "Conflict: how you fight and what you fight about",
    unitNumber: 3,
    blurb: "Your conflict style and the battles you keep refighting.",
    lectureTitle: "3.5 Conflict: how you fight and what you fight about",
    body: `# Conflict: how you fight and what you fight about

Conflict strips away the polish. Under pressure, do you attack, defend, go cold, fix, flee, or fold? Your conflict style is one of your most automatic patterns — and the *topics* you keep fighting about are even more revealing than the style.

## The recurring fight

Most people have one argument they have over and over, in different costumes, with different people. Not being respected. Not being heard. Being controlled. Being abandoned. The recurring theme points at an old, unhealed nerve.

## Winning vs. resolving

Notice whether your aim in conflict is to be *right*, to be *safe*, to *win*, or to actually *resolve* something. They lead to completely different behavior, and most people want one while claiming another.

Describe how you handle conflict and what you find yourself fighting about again and again.`,
  },
  {
    code: "3.6",
    title: "Who you measure yourself against",
    unitNumber: 3,
    blurb: "Your reference group, and the envy it produces.",
    lectureTitle: "3.6 Who you measure yourself against",
    body: `# Who you measure yourself against

You have a reference group — the specific people whose lives function as your scoreboard. Not everyone; a particular set. Who they are, and on what axis you compare, reveals what you actually count as success and where you feel behind.

## Envy is information

The people who make you feel a small, unwelcome pang — that's your reference group announcing itself. Envy is uncomfortable but precise: it points at what you want and haven't let yourself admit wanting. Follow the pang, not the principle.

## The rigged comparison

We compare our insides to other people's outsides, our weak axis to their strong one. Knowing *who* you measure against, and on *what*, lets you see how rigged and selective the contest really is.

Talk about who you measure yourself against, and what the comparison is really about.`,
  },
  {
    code: "3.7",
    title: "What you give and what you withhold",
    unitNumber: 3,
    blurb: "Your generosity and exactly where it stops.",
    lectureTitle: "3.7 What you give and what you withhold",
    body: `# What you give and what you withhold

Everyone gives freely in some areas and clamps down in others. Money, time, attention, praise, affection, honesty, forgiveness, credit. Where you're generous and where you hold back forms a precise fingerprint of what you value and what you protect.

## The withholding is the tell

What you give easily is pleasant but ordinary. What you *withhold* is the revealing part — and it usually traces back to a fear. Withholding praise can guard against feeling lesser. Withholding affection can guard against being hurt. Withholding honesty can keep the peace, or keep control.

## Generous in public, stingy in private?

Watch for the split between the generosity you perform and the one you actually practice with the people closest to you. The private ledger is the true one.

Describe what you give freely and what you hold back — and, if you can, why.`,
  },

  // ----- Unit 4 — The core -----
  {
    code: "4.1",
    title: "Where your confidence is real",
    unitNumber: 4,
    blurb: "Confidence built on something you've actually earned.",
    lectureTitle: "4.1 Where your confidence is real",
    body: `# Where your confidence is real

There are areas where you are quietly, genuinely sure of yourself — not loud about it, just settled. This is earned confidence: built on real competence, tested by experience, no longer needing anyone's agreement. It's worth identifying precisely, because it's a foundation.

## Real confidence is calm

Notice the texture. Genuine confidence doesn't need to announce itself, argue, or defend. It can hear criticism without collapsing because it isn't borrowed from approval. When you describe a domain where you feel this, you'll probably sound different — slower, plainer, less defended.

## Don't undersell it

Many people are oddly shy about naming where they're actually strong, as if it's arrogant. It isn't. Knowing your real ground is as important as knowing your weak ground.

Tell us where your confidence is the real thing — and how you know it's earned.`,
  },
  {
    code: "4.2",
    title: "Where it's a performance",
    unitNumber: 4,
    blurb: "Bravado that's covering for doubt.",
    lectureTitle: "4.2 Where it's a performance",
    body: `# Where it's a performance

The counterpart to earned confidence is the performed kind: the bravado, the certainty, the "I've got this" that's actually managing a doubt underneath. Everyone does it somewhere. The skill is catching where *you* do it.

## Performed confidence is loud

Where real confidence is calm, the performed kind tends to overcorrect — too emphatic, too quick to dismiss doubt, brittle under real challenge. If criticism in some area makes you disproportionately defensive, that's often a sign the confidence there is a costume.

## Why we do it

Usually to get ahead of being exposed. If you act sure, maybe no one will look closely. It can even work — but it's exhausting, and it keeps you from getting the help that would make the confidence real.

Be honest about where your confidence is more performance than fact.`,
  },
  {
    code: "4.3",
    title: "Your deepest insecurity, named plainly",
    unitNumber: 4,
    blurb: "The core fear, said without euphemism.",
    lectureTitle: "4.3 Your deepest insecurity, named plainly",
    body: `# Your deepest insecurity, named plainly

Underneath the performances is usually one core insecurity doing a lot of the work — a fear about your fundamental adequacy. That you're not enough. Not lovable, not capable, not important, not real. It has a specific flavor for each person.

## Naming reduces it

This is the hardest prompt in the course, and naming a fear plainly tends to shrink it — vague dread is heavier than a sentence. You don't owe anyone the rawest version. But saying it in ordinary words, even approximately, changes your relationship to it.

## It's connected to everything

You'll likely notice this insecurity is the root of patterns from earlier units — the image you manage, the criticism that stings, the confidence you perform. That's the point. One fear, many disguises.

Name your deepest insecurity as plainly as you can today. Go only as far as you choose.`,
  },
  {
    code: "4.4",
    title: "What you're genuinely best at",
    unitNumber: 4,
    blurb: "A real strength, owned without flinching.",
    lectureTitle: "4.4 What you're genuinely best at",
    body: `# What you're genuinely best at

After the hard one, a clean question that's harder than it sounds: what are you genuinely best at? Not what you should say, not the modest deflection — the real thing you do better than most people around you.

## Notice the urge to hedge

Many people can name their flaws in detail and go shy on their strengths. If you immediately qualify ("well, I'm okay at…") or change the subject, that reflex is worth watching. Owning a strength plainly is a skill, and avoidance of it is its own tell.

## Strength has a signature

A real strength usually comes with ease, with other people seeking you out for it, with a quiet enjoyment. Look for those markers rather than for what's impressive on paper.

Tell us what you're truly best at — and try to say it without flinching or apologizing.`,
  },
  {
    code: "4.5",
    title: "How you're unlike anyone else",
    unitNumber: 4,
    blurb: "Your genuine distinctiveness.",
    lectureTitle: "4.5 How you're unlike anyone else",
    body: `# How you're unlike anyone else

What makes you, specifically, different? Not "everyone's unique" — that's a comfort, not an answer. The real question is what particular combination of traits, history, taste, and obsession adds up to a person who isn't interchangeable with anyone.

## Distinctiveness is usually a combination

You're rarely the *only* person with any single trait. Distinctiveness comes from the unlikely *mix* — the specific intersection of things you care about, are good at, and can't help being. Look for the combination, not a lone superpower.

## The thing you assume is normal

Often your most distinctive quality is invisible to you because it feels obvious — "doesn't everyone think like this?" No, they don't. The water you swim in is exactly where to look.

Describe how you are genuinely unlike the people around you.`,
  },
  {
    code: "4.6",
    title: "How you're utterly typical",
    unitNumber: 4,
    blurb: "The humbling, connecting universal in you.",
    lectureTitle: "4.6 How you're utterly typical",
    body: `# How you're utterly typical

The humbling mirror of the last prompt: where are you completely ordinary? Running the same patterns as millions of others — the same generational anxieties, the same predictable desires, the same standard-issue defenses you might like to think you're above.

## Typical isn't an insult

Seeing your own clichés clearly is a sign of maturity, not failure. The wish to be exceptional is itself one of the most typical things about modern people. Recognizing where you're average is oddly freeing — it lets you stop performing specialness.

## It's also connection

The typical parts are what you share with everyone. The same fears that make you ordinary are the ones that let you understand other people. There's relief, and even warmth, in admitting you're not the exception.

Be honest about the ways you're utterly typical — standard-issue, like everybody else.`,
  },
  {
    code: "4.7",
    title: "Your primary conflict — the thing you're really trying to resolve",
    unitNumber: 4,
    blurb: "The central tension running underneath everything.",
    lectureTitle:
      "4.7 Your primary conflict — the thing you're really trying to resolve",
    body: `# Your primary conflict

By now patterns have surfaced. This prompt asks you to find the one underneath them — the central, recurring tension your whole life seems organized around resolving. Most people have one. Freedom versus security. Being loved versus being respected. Wanting to be seen versus terrified of it. Control versus surrender.

## It shows up everywhere

A primary conflict isn't a single problem; it's a *shape* that repeats — in your work, your relationships, your contradictions, the same crossroads arriving in different clothes. The push-and-pull you can never quite settle is the candidate.

## You don't resolve it; you recognize it

The point isn't to solve it today. It's to name it, so you can stop being unconsciously run by it. Naming the conflict is the difference between living it blindly and living it with your eyes open.

Take your time. Try to name the central thing you're really trying to resolve.`,
  },
  {
    code: "4.8",
    title: "Capstone: the full profile",
    unitNumber: 4,
    blurb: "Bring the whole arc together into one honest portrait.",
    lectureTitle: "4.8 Capstone: the full profile",
    body: `# Capstone: the full profile

This is the synthesis. Everything so far — who you said you were, how you see the world, how you relate to others, where your confidence is real and where it isn't, your deepest insecurity, your distinctiveness, your primary conflict — comes together here.

## Speak the whole picture

In your final recording, draw it together in your own words: who you actually are, as best you can see yourself now, contradictions included. Not a highlight reel and not a confession — an honest portrait. What's true about you that you can finally say plainly?

## Then let it reflect back

After you submit, the course will assemble your cumulative profile across every dimension and name the primary conflict it sees running through the whole arc. Read it candidly. It won't flatter you. It's meant to be useful, not kind.

Record your full self-portrait. This is the one that ties it all together.`,
  },
];

const ASSIGNMENTS: AssignmentSeed[] = [
  {
    kind: "homework",
    title: "Unit 1 · Who you say you are",
    unitNumber: 1,
    instructions:
      "Four short spoken reflections. Don't script them — just hit record and talk. The analysis listens to how you say things as much as what you say, so let yourself think out loud.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "Introduce yourself. Who are you? Say it however comes naturally — there's no right format. Just give us your honest opening self-portrait.",
        targetSeconds: 60,
        topicCode: "1.1",
        guidance:
          "Don't plan it. Notice what you lead with and what you leave out.",
      },
      {
        mode: "spoken",
        prompt:
          "Walk us through what you actually spend your days doing. Not the résumé version — the real distribution of your hours.",
        targetSeconds: 75,
        topicCode: "1.2",
        guidance: "Describe your days the way a camera would, not a brochure.",
      },
      {
        mode: "spoken",
        prompt:
          "You're given a completely free year — money handled, nobody to answer to, nobody watching. What do you do with it?",
        targetSeconds: 75,
        topicCode: "1.3",
        guidance: "Answer the real question, not the safe, practical one.",
      },
      {
        mode: "spoken",
        prompt:
          "What's the work or activity that doesn't feel like work — the thing you'd do unpaid and lose track of time inside? Describe it concretely.",
        targetSeconds: 60,
        topicCode: "1.4",
        guidance: "It's often not the thing you get the most credit for.",
      },
    ],
  },
  {
    kind: "test",
    title: "Unit 1 · What you're chasing",
    unitNumber: 1,
    instructions:
      "Three deeper reflections to close the unit. Be candid — the unflattering version is the useful one.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "What are you actually chasing in life? Include the parts that feel a little embarrassing to admit out loud.",
        targetSeconds: 75,
        topicCode: "1.5",
        guidance: "Notice where you soften it or laugh it off. That's the spot.",
      },
      {
        mode: "spoken",
        prompt:
          "Forget your salary — what makes you valuable, in your own eyes? What's the currency you measure your worth in?",
        targetSeconds: 60,
        topicCode: "1.6",
        guidance: "Listen for the word 'because.'",
      },
      {
        mode: "spoken",
        prompt:
          "Tell the story of how you got to where you are now. Whatever shape it naturally takes.",
        targetSeconds: 90,
        topicCode: "1.7",
        guidance: "Afterward, notice what genre your story turned out to be.",
      },
    ],
  },
  {
    kind: "homework",
    title: "Unit 2 · Your map of the world",
    unitNumber: 2,
    instructions:
      "Four reflections about how you see reality and your place in it. Say the version you actually live by, not the one that sounds wise.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "How does the world actually look to you? Opportunity or threat, order or chaos, abundant or scarce — describe your default read on reality.",
        targetSeconds: 75,
        topicCode: "2.1",
        guidance: "Describe how it looks, not how it's supposed to look.",
      },
      {
        mode: "spoken",
        prompt:
          "Where do you locate yourself — central to your world, the main character, or more peripheral, in the background of everyone else's story?",
        targetSeconds: 60,
        topicCode: "2.2",
        guidance: "The felt sense matters more than the modest answer.",
      },
      {
        mode: "spoken",
        prompt:
          "Deep down, is the world friendly, hostile, or indifferent toward you? Answer with the one you actually live by.",
        targetSeconds: 60,
        topicCode: "2.3",
        guidance: "Watch for the gap between what you say and how you behave.",
      },
      {
        mode: "spoken",
        prompt:
          "What do you find is wrong with most other people? Be candid about what reliably irritates you.",
        targetSeconds: 60,
        topicCode: "2.4",
        guidance: "Mild dislike is taste; outrage is personal.",
      },
    ],
  },
  {
    kind: "test",
    title: "Unit 2 · Cause and credit",
    unitNumber: 2,
    instructions:
      "Three reflections on what's wrong with you, how much you control, and how you explain your wins and losses.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "What do you think is wrong with you? Say it as plainly as you can manage today.",
        targetSeconds: 75,
        topicCode: "2.5",
        guidance:
          "Notice if it's accurate, inherited harshness, or strategic humility.",
      },
      {
        mode: "spoken",
        prompt:
          "How much control do you feel you have over how your life goes? Answer from how you actually react when something goes wrong.",
        targetSeconds: 60,
        topicCode: "2.6",
        guidance: "Do you scan for what you could've done, or for who did this?",
      },
      {
        mode: "spoken",
        prompt:
          "Talk us through a recent win and a recent setback — and who or what you credit for each.",
        targetSeconds: 75,
        topicCode: "2.7",
        guidance: "The asymmetry between the two is the real lesson.",
      },
    ],
  },
  {
    kind: "homework",
    title: "Unit 3 · The people around you",
    unitNumber: 3,
    instructions:
      "Four reflections about how you relate to others — those you need, those who need you, and what you show versus hide.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "How are you with the people you depend on — for love, money, approval, opportunity? Do you ask easily, or avoid needing anyone?",
        targetSeconds: 75,
        topicCode: "3.1",
        guidance: "Notice how it feels to owe someone, or to need more.",
      },
      {
        mode: "spoken",
        prompt:
          "How are you with the people who depend on you? Be honest about where it's generosity and where it might be control or a need to be needed.",
        targetSeconds: 75,
        topicCode: "3.2",
        guidance:
          "How do you feel when someone stops needing you? That's the tell.",
      },
      {
        mode: "spoken",
        prompt:
          "What impression do you most want to make on people? And how hard do you work to maintain it?",
        targetSeconds: 60,
        topicCode: "3.3",
        guidance: "We rarely manage an image we already trust we have.",
      },
      {
        mode: "spoken",
        prompt:
          "What do you hope people never notice about you? Go to whatever depth you choose — even describing its shape is real work.",
        targetSeconds: 60,
        topicCode: "3.4",
        guidance: "You stay in control of how far you go here.",
      },
    ],
  },
  {
    kind: "test",
    title: "Unit 3 · Friction and comparison",
    unitNumber: 3,
    instructions:
      "Three reflections on conflict, comparison, and what you give versus hold back.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "How do you handle conflict — and what do you find yourself fighting about, again and again?",
        targetSeconds: 75,
        topicCode: "3.5",
        guidance: "Are you trying to be right, to be safe, to win, or to resolve?",
      },
      {
        mode: "spoken",
        prompt:
          "Who do you measure yourself against? Be specific, and be honest about what the comparison is really about.",
        targetSeconds: 60,
        topicCode: "3.6",
        guidance: "Follow the pang of envy — it's precise information.",
      },
      {
        mode: "spoken",
        prompt:
          "What do you give freely, and what do you hold back — your time, money, praise, affection, honesty? And, if you can, why?",
        targetSeconds: 75,
        topicCode: "3.7",
        guidance: "The withholding is the tell. Check the private ledger.",
      },
    ],
  },
  {
    kind: "homework",
    title: "Unit 4 · Confidence and its mask",
    unitNumber: 4,
    instructions:
      "Four reflections moving into the core: where your confidence is real, where it's performed, your deepest insecurity, and what you're truly best at.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "Where is your confidence the real, earned thing? Describe an area where you're quietly sure of yourself — and how you know it's earned.",
        targetSeconds: 60,
        topicCode: "4.1",
        guidance: "Real confidence is calm. Notice if you sound different.",
      },
      {
        mode: "spoken",
        prompt:
          "Where is your confidence more of a performance — bravado covering a doubt underneath?",
        targetSeconds: 60,
        topicCode: "4.2",
        guidance: "Performed confidence tends to be loud and easily rattled.",
      },
      {
        mode: "spoken",
        prompt:
          "Name your deepest insecurity as plainly as you can today. Go only as far as you choose — even an approximate version counts.",
        targetSeconds: 75,
        topicCode: "4.3",
        guidance: "Naming a fear in ordinary words tends to shrink it.",
      },
      {
        mode: "spoken",
        prompt:
          "What are you genuinely best at? Say it without flinching, hedging, or apologizing.",
        targetSeconds: 60,
        topicCode: "4.4",
        guidance: "Watch the urge to immediately qualify or deflect.",
      },
    ],
  },
  {
    kind: "test",
    title: "Unit 4 · Distinct and typical",
    unitNumber: 4,
    instructions:
      "Three reflections on what makes you different, where you're ordinary, and the central conflict beneath it all.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "How are you genuinely unlike the people around you? Look for the unlikely combination, not a single superpower.",
        targetSeconds: 60,
        topicCode: "4.5",
        guidance: "Often it's the thing you assume is normal.",
      },
      {
        mode: "spoken",
        prompt:
          "Now the mirror: how are you utterly typical — standard-issue, running the same patterns as everyone else?",
        targetSeconds: 60,
        topicCode: "4.6",
        guidance: "Seeing your own clichés clearly is maturity, not failure.",
      },
      {
        mode: "spoken",
        prompt:
          "Try to name your primary conflict — the central tension your life seems organized around resolving. Take your time.",
        targetSeconds: 90,
        topicCode: "4.7",
        guidance: "Look for the shape that repeats in different clothes.",
      },
    ],
  },
  {
    kind: "capstone",
    title: "Capstone · The full profile",
    unitNumber: 4,
    instructions:
      "The final reflection. Bring the whole arc together into one honest self-portrait. After you submit, your cumulative profile and primary conflict will be assembled across everything you've recorded.",
    prompts: [
      {
        mode: "spoken",
        prompt:
          "This is the synthesis. In your own words, who are you — really? Draw together everything from the course: how you see yourself and the world, how you relate to others, where your confidence is real and where it isn't, your insecurity, your distinctiveness, and your primary conflict. Contradictions included. Give us the honest, full portrait.",
        targetSeconds: 180,
        topicCode: "4.8",
        guidance:
          "Not a highlight reel and not a confession — an honest portrait. What's finally true that you can say plainly?",
      },
    ],
  },
];

export async function seedSpeakingIfEmpty(): Promise<void> {
  const existing = await db
    .select({ id: speakingTopicsTable.id })
    .from(speakingTopicsTable)
    .limit(1);
  if (existing.length > 0) return;

  logger.info("Seeding KnowThySelf course content");

  const topicIdByCode = new Map<string, number>();

  for (let i = 0; i < TOPICS.length; i += 1) {
    const t = TOPICS[i]!;
    const [topic] = await db
      .insert(speakingTopicsTable)
      .values({
        code: t.code,
        title: t.title,
        unitNumber: t.unitNumber,
        blurb: t.blurb,
        position: i,
      })
      .returning();
    topicIdByCode.set(t.code, topic!.id);

    await db.insert(speakingLecturesTable).values({
      topicId: topic!.id,
      unitNumber: t.unitNumber,
      code: t.code,
      title: t.lectureTitle,
      body: t.body,
      position: i,
    });
  }

  for (let i = 0; i < ASSIGNMENTS.length; i += 1) {
    const a = ASSIGNMENTS[i]!;
    const [assignment] = await db
      .insert(speakingAssignmentsTable)
      .values({
        kind: a.kind,
        title: a.title,
        unitNumber: a.unitNumber,
        position: i,
        instructions: a.instructions,
      })
      .returning();

    for (let p = 0; p < a.prompts.length; p += 1) {
      const prompt = a.prompts[p]!;
      await db.insert(speakingPromptsTable).values({
        assignmentId: assignment!.id,
        topicId: prompt.topicCode
          ? (topicIdByCode.get(prompt.topicCode) ?? null)
          : null,
        position: p,
        mode: prompt.mode,
        prompt: prompt.prompt,
        targetSeconds: prompt.targetSeconds ?? null,
        rubric: prompt.rubric ?? null,
        guidance: prompt.guidance ?? null,
      });
    }
  }

  logger.info("KnowThySelf course content seeded");
}
