import type { Dictionary } from './en';

/**
 * French strings. Typed as `Dictionary`, so omitting a key fails the build.
 */
export const fr: Dictionary = {
  'brand.forge': 'MVP Forge',
  'brand.by': 'par Fyardlest',
  'app.title': 'Le Chrono de Soixante Secondes',
  'app.tagline': 'Coder. Réfléchir. Résoudre.',
  'app.pitch': '60 secondes. 1 bug. Peux-tu le corriger ?',

  'splash.cta': 'Commencer',
  'splash.placeholder': 'La carte de défi arrive en M5.',

  'game.greeting': 'Salut {username}',
  'game.loading': 'Chargement…',
  'game.error': 'Serveur injoignable.',
  'game.editor_loading': 'Chargement de l’éditeur…',

  'timer.left': 'restantes',

  'challenge.type.bug_fix': 'Corrigez le bug',
  'challenge.type.complete_function': 'Complétez la fonction',
  'challenge.type.predict_output': 'Prédisez la sortie',
  'challenge.type.find_bug': 'Trouvez le bug',
  'challenge.type.logic': 'Défi de logique',
  'challenge.type.optimize': 'Optimisez',

  'challenge.difficulty.easy': 'Facile',
  'challenge.difficulty.medium': 'Moyen',
  'challenge.difficulty.hard': 'Difficile',
  'challenge.difficulty.expert': 'Expert',

  'action.run': 'Exécuter',
  'action.running': 'Exécution…',
  'action.submit': 'Valider',
  'action.checking': 'Vérification…',

  'run.tests': 'Tests',
  'run.timeout':
    'Votre code a tourné trop longtemps et a été arrêté. Boucle infinie ?',
  'run.blocked': 'Cet environnement refuse d’exécuter du code.',
  'run.expected_got': 'attendu {expected}, obtenu {received}',
  'run.wrong_answer': 'Pas celle-ci.',

  'attempt.practice':
    'Partie d’entraînement — votre tentative classée sur ce défi est déjà utilisée.',
  'attempt.ranked': 'Tentative classée',
  'attempt.practice_done': 'Entraînement — non classé',

  'result.solved': 'Résolu !',
  'result.timeup': 'Temps écoulé',
  'result.time': 'Temps : {seconds} secondes',
  'result.encourage': 'Il s’en fallait de peu. C’est le chrono, le plus dur.',
  'result.points': '⚡ {points} points',
  'result.implausible':
    'C’était trop rapide pour être réel, la tentative n’a pas été enregistrée.',
  'result.score_soon': 'Le classement arrive en M4.',
  'result.retry': 'Réessayer',
  'result.more': 'Plus de défis',

  'lang.label': 'Langue',
  'lang.en': 'English',
  'lang.fr': 'Français',
};
