## ADDED Requirements

### Requirement: PDF original readable on a phone

The PDF original, on triage and on the contract review, SHALL open fit to the frame's width (`#view=FitH` on its `blob:` address), with a frame that takes 60 to 75% of a phone screen's height, so the page still shows below it and a finger outside the frame scrolls the page, and SHALL offer "Abrir PDF em tela cheia", which opens the same `blob:` address, without the fragment, in a new tab. A photo SHALL NOT offer the button.

#### Scenario: PDF on a 360 px phone

- **WHEN** the manager opens a PDF original on a 360 to 430 px wide screen
- **THEN** the frame's address ends in `#view=FitH`, the frame is no wider than the screen, between 60 and 75% of a 700 px tall screen, at least 25% of the screen is left below it, and "Abrir PDF em tela cheia" opens the same file in a new tab

#### Scenario: Photo original

- **WHEN** the original is a JPEG or PNG photo
- **THEN** no "Abrir PDF em tela cheia" button is shown
