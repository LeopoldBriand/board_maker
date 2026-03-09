import jsPDF from "jspdf";
import { marked } from "marked";

export async function genPdfObject(imgData) {
    const pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: "a4",
    });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const contentWidth = 1200;
    const scale = pageWidth / contentWidth;
    const markdownContent = `
# Title
## Subtitle

![Preview Image](${imgData})
`;
    const htmlContent = await marked(markdownContent);
    const container = document.createElement("div");
    container.style.margin = "0 auto";
    container.style.textAlign = "left";
    container.innerHTML = htmlContent; // Render HTML from Markdown
    container.style.width = `${contentWidth}px`;
    const title = container.querySelector("h1"); // Select General Title
    const image = container.querySelector("img"); // Select Image

    if (title) {
        title.style.textAlign = "center";
    }

    if (image) {
        image.style.display = "block"; // Make the image a block element
        image.style.margin = "0 auto"; // Center the image horizontally
    }
    await pdf.html(container, {
        x: 20,
        y: 20,
        html2canvas: {
            scale, // Scale the content to fit the page
        },
    });
    return pdf;
}