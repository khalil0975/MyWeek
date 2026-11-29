# MyWeek

Een responsive weekplanner in het Nederlands. Werkt met React en Vite en is klaar voor GitHub Pages.

## Functies
- Weekoverzicht van maandag tot zondag
- Vorige/volgende week en knop Vandaag
- Momenten toevoegen en verwijderen
- Categorieën: School, Werk en Persoonlijk
- Begin- en einduur plus optionele notitie
- Licht en donker thema
- Automatisch lokaal bewaren in de browser

## Uploaden naar GitHub
1. Download en pak `MyWeek-GitHub-Pages.zip` uit.
2. Open je GitHub-repository.
3. Upload **de inhoud** van de map `MyWeek` naar de hoofdmap van je repository. De map `src` en de map `.github` moeten mee.
4. Commit de wijzigingen naar de branch `main`.
5. Open in GitHub je repository: **Settings → Pages**.
6. Kies bij Build and deployment voor **GitHub Actions**.
7. Ga naar **Actions** en wacht tot de workflow **Deploy MyWeek to GitHub Pages** groen is.
8. Open de website via **Settings → Pages**.

## Lokaal testen (optioneel)
Vereist Node.js 20 of hoger:
```bash
npm install
npm run dev
```
Voor een productiebuild:
```bash
npm run build
npm run preview
```

## Opslag
Afspraken en thema worden lokaal in de browser opgeslagen. Ze worden niet automatisch gesynchroniseerd tussen verschillende apparaten of browsers.
