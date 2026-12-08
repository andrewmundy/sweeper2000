const adjectives = [
  "Silly", "Jumpy", "Sneaky", "Fluffy", "Bouncy", "Giggly", "Wobbly", "Wiggly", "Bubbly", "Sparkly",
  "Zany", "Quirky", "Goofy", "Wacky", "Jolly", "Loopy", "Dizzy", "Perky", "Zippy", "Snuggly",
  "Fuzzy", "Puffy", "Squiggly", "Squishy", "Twirly", "Whimsical", "Bumpy", "Jiggly", "Cuddly", "Frilly",
  "Swirly", "Giddy", "Playful", "Peppy", "Chirpy", "Bubbly", "Cheerful", "Merry", "Jolly", "Jaunty",
]

const nouns = [
  "Penguin", "Unicorn", "Koala", "Panda", "Sloth", "Narwhal", "Llama", "Platypus", "Axolotl", "Quokka",
  "Hedgehog", "Otter", "Capybara", "Alpaca", "Chinchilla", "Fennec", "Meerkat", "Wombat", "Lemur", "Manatee",
  "Raccoon", "Red Panda", "Armadillo", "Chameleon", "Pangolin", "Tapir", "Aardvark", "Kiwi", "Dugong", "Numbat",
  "Echidna", "Quetzal", "Okapi", "Binturong", "Coatimundi", "Dik-dik", "Fossa", "Gerenuk", "Hoatzin", "Aye-aye",
]
const emojiIcons = ["😀", "😎", "🤠", "🤓", "🥳", "😺", "🐵", "🦄", "🐼", "🐨", "🦥", "🦙"]

export function generateSillyName(): string {
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)]
  const noun = nouns[Math.floor(Math.random() * nouns.length)]
  return `${adjective}${noun}`
}

export function generateRandomEmoji(): string {
  return emojiIcons[Math.floor(Math.random() * emojiIcons.length)]
}
