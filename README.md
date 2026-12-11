# TwinIA Dentaire — site de prospection

Site vitrine + démo interactive pour vendre l'automatisation aux cabinets et centres dentaires.
Conçu pour être montré **en rendez-vous, sur tablette ou téléphone** : tout fonctionne hors backend, dans le navigateur.

Stack : Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Recharts · lucide-react · sonner. Hébergement prévu : Vercel.

## Démarrer

```powershell
npm install
npm run dev     # http://localhost:3000
npm run build   # vérification avant chaque commit
npm run lint
```

## Ce que contient le site

| Page | Rôle |
|---|---|
| `/` | Site vitrine : constat, 8 modules, parcours patient, « une journée au cabinet », calculateur de rentabilité, mise en place, sécurité HDS/RGPD, offres, FAQ, formulaire de démo |
| `/diagnostic` | Diagnostic en 5 étapes : chiffre ce que le cabinet récupère et recommande une offre. **`/diagnostic?terrain`** = mode terrain (notes de visite + liste des diagnostics de l'appareil + export CSV) |
| `/demo` | Logiciel du cabinet fictif « Cabinet Dentaire des Brotteaux » (3 praticiens) |
| `/demo/agenda` | Vue jour par praticien / semaine, créneau d'urgence réservé, création de RDV, annulation → liste d'attente |
| `/demo/secretariat` | 5 appels types joués avec voix (synthèse vocale du navigateur) + mode « Essayez vous-même » (chat à règles). Les appels créent de vrais RDV dans l'agenda |
| `/demo/patients` et `/demo/patients/[id]` | Liste filtrable, fiche complète (RDV, devis, SMS, appels, notes), création de devis |
| `/demo/devis` | Kanban des devis, séquence de relance J+2 / J+7 / J+14 (appel IA) / J+30, relance rédigée et modifiable |
| `/demo/rappels` | Rappels 48 h, campagne de rappels de contrôle annuel, historique SMS, aperçu téléphone |
| `/demo/avis` | Avis Google avec réponses proposées par l'IA, publication en 1 clic |
| `/demo/messagerie` | Boîte mail triée (patients, labo, mutuelle…) avec brouillons à valider — reprise du workflow n8n « Assistant Mails Client » |
| `/demo/automatisations` | Catalogue des 12 workflows (on/off, lancer, détail des étapes, journal) — reprise du module de La Table des Dombes |
| `/demo/statistiques` | Appels par jour, RDV par canal, CA des devis signés |
| `/rdv` | Prise de RDV **côté patient** (mobile) : le RDV apparaît dans l'agenda de la démo |
| `/devis/[id]` | Devis **côté patient** : reste à charge, paiement en plusieurs fois, signature au doigt |

### Astuces pour les rendez-vous
- **Mode live** (bouton en haut de la démo) : l'IA traite un appel, une confirmation SMS, un devis ou un avis toutes les 8 s, avec notifications. Idéal pour laisser tourner pendant qu'on parle.
- Ouvrir `/rdv` ou `/devis/d2` sur **le téléphone du dentiste**… ne marchera pas avec l'agenda de ta tablette (les données sont locales à chaque appareil). Pour l'effet « je réserve et ça apparaît », ouvre `/rdv` dans un **autre onglet du même appareil** : les onglets se synchronisent en direct.
- « Réinitialiser la démo » (menu de gauche) remet les données à zéro. Elles se régénèrent aussi chaque jour pour rester centrées sur aujourd'hui.

## Réglages à faire

- `lib/site.ts` : téléphone, email, lien de prise de RDV, nom de marque, offres et prix.
- `app/mentions-legales/page.tsx` : raison sociale, SIRET, adresse.
- Variables d'environnement (Vercel), voir `.env.example` :

| Variable | Rôle |
|---|---|
| `N8N_CONTACT_WEBHOOK_URL` | reçoit les demandes de démo et diagnostics (vide = journalisé seulement) |
| `N8N_WEBHOOK_SECRET` | signature HMAC-SHA256 dans l'en-tête `X-Signature` |

Chaque demande est aussi gardée dans le navigateur (`localStorage`) : rien n'est perdu sur le terrain sans réseau.

## Structure

- `lib/demo/seed.ts` : génération déterministe des données (64 patients, ~6 semaines d'agenda, 22 devis, 46 appels, SMS, avis, mails, journal).
- `lib/demo/store.ts` : store navigateur (`useSyncExternalStore` + localStorage + synchro entre onglets) et toutes les actions.
- `lib/demo/slots.ts` : calcul des créneaux libres (horaires, plage d'urgence 11h30-12h).
- `lib/demo/scenarios.ts` : scripts d'appels et moteur de dialogue du mode « Essayez vous-même ».
- `lib/demo/live.ts` : événements du mode live.
- `lib/demo/automations.ts` : catalogue des automatisations (noms des workflows n8n).
- `components/site/*` : vitrine (héros animé, calculateur, formulaire). `components/demo/*` : coque de l'app.

## Points d'attention commerciaux
- Les chiffres du calculateur sont des **estimations** aux hypothèses affichées (60 % des appels décrochés aboutissent, moitié des lapins évitée, +10 points de signature).
- Le site promet un **hébergement HDS** et un **contrat de sous-traitance RGPD** : à garantir dans l'offre réelle.
- Aucun témoignage client n'est inventé : la démo est explicitement un cabinet fictif.
