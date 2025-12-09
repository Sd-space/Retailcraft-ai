# RetailCraft AI

## Objective
RetailCraft AI aims to help advertisers quickly create professional, visually appealing, and compliant marketing creatives without requiring agency support or expert design skills. The main goal of this tool is to simplify creative production, ensure compliance, and boost efficiency in designing marketing creatives.

## Implementation
RetailCraft AI is a web-based creative builder powered by several AI components:

*   **AI Asset Understanding:** AI analyzes uploaded packshots, logos, and backgrounds to understand their color schemes, styles, and product focus.
*   **AI Component Generation:** Text-to-image models are utilized to generate graphic elements and images. These components can then be easily overlaid onto the creative using a drag-and-drop interface.
*   **AI Compliance Understanding:** Users can upload retailer or brand rules in TXT or PDF format. The AI then assists by suggesting rules and design layouts based on these guidelines, thereby reducing the likelihood of violations.

## Final Output
Users can edit the creative as they desire, ensuring it remains compliant and customizable. The final images can be exported in PNG/JPEG format, with a file size under 500KB.

## Getting Started

### Prerequisites
*   Node.js (LTS version)
*   npm or yarn
*   Python 3.8+ (for AI/ML backend services)

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/Sd-space/Retailcraft-ai.git
    cd Retailcraft-ai
    ```

2.  **Frontend Setup:**
    ```bash
    cd frontend
    npm install # or yarn install
    npm run dev # or yarn dev
    ```

## Usage
*   Access the frontend application at `http://localhost:3000` (or your configured port).
*   Utilize the creative builder to design and generate marketing creatives.

## License
This project is licensed under the MIT License - see the `LICENSE` file for details.
