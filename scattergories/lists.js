(function (root, factory) {
  'use strict';
  const data = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = data;
  } else {
    root.SCATTER_LISTS = data.lists;
    root.SCATTER_LETTERS = data.letters;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function makeList(id, title, icon, accent, prompts) {
    return Object.freeze({
      id,
      title,
      icon,
      accent,
      prompts: Object.freeze(prompts),
    });
  }

  const lists = Object.freeze([
    makeList(1, 'Animal Parade', '🐾', 'coral', [
      'A pet you would love',
      'An animal that lives in water',
      'An animal with stripes or spots',
      'A farm animal',
      'A tiny bug',
      'An animal that can fly',
    ]),
    makeList(2, 'Yummy Bites', '🍎', 'yellow', [
      'A fruit you love',
      'A breakfast food',
      'A vegetable',
      'A sweet treat',
      'A drink you enjoy',
      'A topping for pizza',
    ]),
    makeList(3, 'Wild Weather', '🌦️', 'blue', [
      'Something that falls from the sky',
      'Something that keeps you cool',
      'Something that keeps you warm',
      'A kind of storm',
      'Something you see during a storm',
      'Something that blows in the wind',
    ]),
    makeList(4, 'Super School', '🎒', 'teal', [
      'Something in your pencil case',
      'A subject you learn at school',
      'Something in your classroom',
      'A person who works at school',
      'Something in your backpack',
      'A word about reading or writing',
    ]),
    makeList(5, 'Colorful World', '🌈', 'pink', [
      'Something red',
      'Something yellow',
      'Something blue',
      'Something green',
      'Something round',
      'Something soft',
    ]),
    makeList(6, 'Busy Kitchen', '🍳', 'green', [
      'Something in a kitchen',
      'A tool you use to cook',
      'Something that smells yummy',
      'Something in the fridge',
      'Something you eat with a spoon',
      'A topping for pancakes',
    ]),
    makeList(7, 'Home Sweet Home', '🏠', 'coral', [
      'Something in your bedroom',
      'Something in the bathroom',
      'Something you sit on',
      'Something in a garden',
      'A chore you can help with',
      'Something that keeps a room tidy',
    ]),
    makeList(8, 'Outdoor Adventure', '🌲', 'teal', [
      'Something you see in a park',
      'Something that grows outside',
      'A place to play outside',
      'Something you can climb',
      'Something you wear outdoors',
      'A small creature in nature',
    ]),
    makeList(9, 'Happy Hobbies', '🎨', 'yellow', [
      'Something you do for fun',
      'Something you draw or paint with',
      'A game you play',
      'Something you build or make',
      'A sport you play',
      'Something to do on a rainy day',
    ]),
    makeList(10, 'Wear It Well', '👕', 'pink', [
      'Something on your head',
      'Something on your feet',
      'Something with pockets',
      "Something you wear when it's cold",
      "Something you wear when it's sunny",
      'A color or pattern for clothes',
    ]),
    makeList(11, 'Music & Motion', '🎵', 'blue', [
      'A musical instrument',
      'A song you love',
      'Something you do at a party',
      'Something you clap or tap to',
      'A person who performs',
      'A noise your body can make',
    ]),
    makeList(12, 'Birthday Bash', '🎈', 'coral', [
      'Something at a birthday party',
      'A birthday treat',
      'Something you give as a gift',
      'Something that hangs up as decoration',
      'A game to play at a party',
      'A person you invite',
    ]),
    makeList(13, 'Space Explorers', '🚀', 'blue', [
      'Something in space',
      'Something you see in the night sky',
      'Something an astronaut wears',
      'A make-believe space creature',
      'Something that flies',
      'Something in a space story',
    ]),
    makeList(14, 'Helping Hands', '🦸', 'green', [
      'A person who helps others',
      'Something a doctor uses',
      'A vehicle that saves people',
      'A place that keeps us safe',
      'Something a teacher does',
      'A kind thing you can do',
    ]),
    makeList(15, 'Story Time', '📚', 'yellow', [
      'A storybook character',
      'A place in a fairy tale',
      'Something a giant might own',
      'Something magical',
      'Something in a library',
      'Something a hero might carry',
    ]),
    makeList(16, 'On the Go', '🚗', 'teal', [
      'Something with wheels',
      'A place to visit',
      'Something you pack for a trip',
      'A way to travel',
      'Something you see at the beach',
      'A snack for the road',
    ]),
  ]);

  const letters = Object.freeze([
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'W',
  ]);

  return Object.freeze({ lists, letters });
});
