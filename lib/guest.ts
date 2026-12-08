const adjectives = [
  "Silly", "Jumpy", "Sneaky", "Fluffy", "Bouncy", "Giggly", "Wobbly", "Wiggly", "Bubbly", "Sparkly",
  "Zany", "Quirky", "Goofy", "Wacky", "Jolly", "Loopy", "Dizzy", "Perky", "Zippy", "Snuggly",
  "Fuzzy", "Puffy", "Squiggly", "Squishy", "Twirly", "Whimsical", "Bumpy", "Jiggly", "Cuddly", "Frilly",
  "Swirly", "Giddy", "Playful", "Peppy", "Chirpy", "Cheerful", "Merry", "Jaunty",
]
const nouns = [
  "Penguin", "Unicorn", "Koala", "Panda", "Sloth", "Narwhal", "Llama", "Platypus", "Axolotl", "Quokka",
  "Hedgehog", "Otter", "Capybara", "Alpaca", "Chinchilla", "Fennec", "Meerkat", "Wombat", "Lemur", "Manatee",
  "Raccoon", "RedPanda", "Armadillo", "Chameleon", "Pangolin", "Tapir", "Aardvark", "Kiwi", "Dugong", "Numbat",
  "Echidna", "Quetzal", "Okapi", "Binturong", "Coatimundi", "Dikdik", "Fossa", "Gerenuk", "Hoatzin", "AyeAye",
]
export const EMOJIS = ["😀", "😎", "🤠", "🤓", "🥳", "😺", "🐵", "🦄", "🐼", "🐨", "🦥", "🦙"]

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]

export const sillyName = () => `${pick(adjectives)}${pick(nouns)}`
export const randomEmoji = () => pick(EMOJIS)
