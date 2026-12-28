export const SNIPPETS = [
  {
    lang: 'css', filename: 'style.css',
    code: `.planet {
  width: 80px;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(
    at 30% 20%, #ffde92,
    #ff6814 50%, #721535
  );
}`,
  },
  {
    lang: 'javascript', filename: 'orbit.js',
    code: `const moon =
  document.querySelector('.moon');

moon.style.offsetPath =
  'ellipse(44% 30% at center)';

moon.animate({
  offsetDistance: ['0%', '100%']
}, 3200);`,
  },
  {
    lang: 'jsx', filename: 'App.jsx',
    code: `function Galaxy() {
  return (
    <div className="galaxy">
      <Planet />
      <Planet />
      <Planet />
    </div>
  );
}`,
  },
  {
    lang: 'html', filename: 'index.html',
    code: `<article class="space">
  <div class="planet">
    <span class="ring"></span>
  </div>
  <h2>Saturn</h2>
</article>`,
  },
  {
    lang: 'python', filename: 'moons.py',
    code: `moons = [
    "Titan",
    "Rhea",
    "Dione",
]

for n, moon in enumerate(moons, 1):
    print(f"{n}. {moon}")`,
  },
  {
    lang: 'php', filename: 'planet.php',
    code: `<?php
$name = "Saturn";
$type = "Gas giant";
?>

<h2><?= $name ?></h2>
<p><?= $type ?></p>`,
  },
]
