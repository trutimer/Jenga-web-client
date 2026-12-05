import os
import pymupdf
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, PageBreak, KeepTogether
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

# Paths
docs_dir = r"d:\VueJS\DukaPro\public\docs"
os.makedirs(docs_dir, exist_ok=True)
pdf_path = os.path.join(docs_dir, "Jenga_Concept_Note.pdf")

# Palette
NAVY_PRIMARY   = colors.HexColor("#0F172A")  # Deep Slate Navy
NAVY_SECONDARY = colors.HexColor("#1E293B")  # Medium Slate
BRAND_ORANGE   = colors.HexColor("#EA580C")  # Jenga Vibrant Orange
ACCENT_AMBER   = colors.HexColor("#D97706")  # Warm Amber
BRAND_LIGHT_BG = colors.HexColor("#F8FAFC")  # Off-white / light slate
CARD_BG        = colors.HexColor("#F1F5F9")  # Card Slate Gray
HIGHLIGHT_BG   = colors.HexColor("#FFF7ED")  # Warm Orange Light BG
BORDER_LIGHT   = colors.HexColor("#CBD5E1")  # Clean slate border
BORDER_ORANGE  = colors.HexColor("#FDBA74")  # Orange border
TEXT_MUTED     = colors.HexColor("#475569")  # Slate 600
TEXT_DARK      = colors.HexColor("#0F172A")  # Slate 900
EMERALD_GREEN  = colors.HexColor("#047857")  # Deep Emerald
GOLD_TINT      = colors.HexColor("#FEF3C7")  # Subtle Amber for Jenga column

# Numbered Canvas for Running Headers and Footers
class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 7.5)
        self.setFillColor(TEXT_MUTED)

        # Draw footer line and text
        self.setStrokeColor(BORDER_LIGHT)
        self.setLineWidth(0.75)
        self.line(28, 28, 595.28 - 28, 28)

        footer_text = "JENGA POS & RETAIL ERP • Confidential Strategic Concept Note • Sintax Tanzania"
        self.drawString(28, 17, footer_text)

        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(595.28 - 28, 17, page_str)

        # Draw running top accent line on page 2+
        if self._pageNumber > 1:
            self.setStrokeColor(BRAND_ORANGE)
            self.setLineWidth(2)
            self.line(28, 841.89 - 18, 595.28 - 28, 841.89 - 18)
            self.drawString(28, 841.89 - 28, "JENGA PLATFORM CONCEPT NOTE — ARCHITECTURE & COMPETITIVE STRATEGY")
            self.drawRightString(595.28 - 28, 841.89 - 28, "RELEASE v4.6")
            self.setStrokeColor(BORDER_LIGHT)
            self.setLineWidth(0.5)
            self.line(28, 841.89 - 32, 595.28 - 28, 841.89 - 32)

        self.restoreState()

styles = getSampleStyleSheet()

# Typography
h_title = ParagraphStyle(
    'MainTitle',
    fontName='Helvetica-Bold',
    fontSize=16,
    leading=19,
    textColor=colors.white,
    spaceAfter=0
)

h_subtitle = ParagraphStyle(
    'MainSubtitle',
    fontName='Helvetica',
    fontSize=8.5,
    leading=12,
    textColor=colors.HexColor("#FED7AA"),
    spaceAfter=0
)

badge_style = ParagraphStyle(
    'Badge',
    fontName='Helvetica-Bold',
    fontSize=7.5,
    leading=10,
    textColor=colors.white,
    alignment=2
)

section_heading = ParagraphStyle(
    'SecHeading',
    fontName='Helvetica-Bold',
    fontSize=9.5,
    leading=13,
    textColor=BRAND_ORANGE,
    spaceBefore=0,
    spaceAfter=4
)

section_heading_p2 = ParagraphStyle(
    'SecHeadingP2',
    fontName='Helvetica-Bold',
    fontSize=9.5,
    leading=13,
    textColor=BRAND_ORANGE,
    spaceBefore=2,
    spaceAfter=4
)

body_text = ParagraphStyle(
    'BodyTextCustom',
    fontName='Helvetica',
    fontSize=8,
    leading=11.2,
    textColor=TEXT_DARK,
    spaceAfter=0
)

body_bullet = ParagraphStyle(
    'BodyBullet',
    fontName='Helvetica',
    fontSize=7.8,
    leading=10.8,
    textColor=TEXT_DARK,
    spaceAfter=2
)

problem_title = ParagraphStyle(
    'ProbTitle',
    fontName='Helvetica-Bold',
    fontSize=8,
    leading=10.5,
    textColor=NAVY_PRIMARY,
    spaceAfter=2
)

problem_body = ParagraphStyle(
    'ProbBody',
    fontName='Helvetica',
    fontSize=7.3,
    leading=10,
    textColor=TEXT_DARK,
    spaceAfter=0
)

card_title = ParagraphStyle(
    'CardTitle',
    fontName='Helvetica-Bold',
    fontSize=8.5,
    leading=11.5,
    textColor=NAVY_PRIMARY,
    spaceAfter=2
)

card_body = ParagraphStyle(
    'CardBody',
    fontName='Helvetica',
    fontSize=7.6,
    leading=10.6,
    textColor=TEXT_DARK,
    spaceAfter=0
)

ai_title = ParagraphStyle(
    'AiTitle',
    fontName='Helvetica-Bold',
    fontSize=9,
    leading=12,
    textColor=BRAND_ORANGE,
    spaceAfter=3
)

ai_body = ParagraphStyle(
    'AiBody',
    fontName='Helvetica',
    fontSize=7.8,
    leading=10.8,
    textColor=TEXT_DARK,
    spaceAfter=0
)

ai_example = ParagraphStyle(
    'AiExample',
    fontName='Helvetica-Oblique',
    fontSize=7.3,
    leading=10,
    textColor=NAVY_PRIMARY,
    spaceAfter=2
)

table_header = ParagraphStyle(
    'THeader',
    fontName='Helvetica-Bold',
    fontSize=7.2,
    leading=9.5,
    textColor=colors.white,
    alignment=0
)

table_body = ParagraphStyle(
    'TBody',
    fontName='Helvetica',
    fontSize=7,
    leading=9.2,
    textColor=TEXT_DARK,
    alignment=0
)

table_body_bold = ParagraphStyle(
    'TBodyBold',
    fontName='Helvetica-Bold',
    fontSize=7,
    leading=9.2,
    textColor=NAVY_PRIMARY,
    alignment=0
)

table_body_jenga = ParagraphStyle(
    'TBodyJenga',
    fontName='Helvetica-Bold',
    fontSize=7,
    leading=9.2,
    textColor=BRAND_ORANGE,
    alignment=0
)

def build_2page_pdf():
    # A4 Dimensions: 595.28 x 841.89 points
    # Margins: left=28, right=28, top=26, bottom=34
    # Printable Width = 595.28 - 56 = 539.28 points
    doc = SimpleDocTemplate(
        pdf_path,
        pagesize=A4,
        leftMargin=28,
        rightMargin=28,
        topMargin=26,
        bottomMargin=34
    )

    story = []

    # =========================================================================
    # PAGE 1: VISION, MARKET FRICTION & CORE ARCHITECTURAL PILLARS
    # =========================================================================

    # 1. HEADER BANNER
    header_content = [
        [
            Paragraph("<b>JENGA POS &amp; RETAIL ERP PLATFORM</b>", h_title),
            Paragraph("<b>EXECUTIVE CONCEPT NOTE</b><br/><font color='#FED7AA'>Release v4.6 • Sintax Tanzania</font>", badge_style)
        ],
        [
            Paragraph("Next-Generation Operating System for High-Velocity Retail, Wholesale &amp; Multi-Branch Enterprises", h_subtitle),
            Paragraph("<b>Audience:</b> Executives, Investors &amp; Merchants", badge_style)
        ]
    ]
    t_header = Table(header_content, colWidths=[380, 159])
    t_header.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), NAVY_PRIMARY),
        ('PADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOX', (0,0), (-1,-1), 1.2, BRAND_ORANGE)
    ]))
    story.append(t_header)
    story.append(Spacer(1, 8))

    # 2. SECTION 1: THE MARKET REALITY & THE PROBLEMS JENGA SOLVES
    story.append(Paragraph("1. THE COMMERCIAL PROBLEM: WHY CONVENTIONAL RETAIL SYSTEMS FAIL", section_heading))
    
    prob1 = [
        Paragraph("<b>The Connectivity Trap</b>", problem_title),
        Paragraph("Cloud POS systems (Shopify, Square, Loyverse) assume reliable high-speed fiber. During power blackouts or cellular drops, checkout lanes freeze, cashiers can't print receipts, and customer lines abandon purchases.", problem_body)
    ]
    prob2 = [
        Paragraph("<b>The Margin Leakage Epidemic</b>", problem_title),
        Paragraph("Fragmented cash registers lack internal fraud controls. Unrecorded voids, unauthorized discounts, untracked cash drawer drops, and undocumented inventory shrinkage leak 8% to 15% of annual gross retail earnings.", problem_body)
    ]
    prob3 = [
        Paragraph("<b>The Multi-Branch Blindspot</b>", problem_title),
        Paragraph("When merchants scale to 2+ branches and a central warehouse, stock visibility collapses. Store managers guess restocking orders; one branch stocks out of top sellers while another branch accumulates expiring dead stock.", problem_body)
    ]

    t_probs = Table([[prob1, prob2, prob3]], colWidths=[177, 177, 177])
    t_probs.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), BRAND_LIGHT_BG),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_LIGHT),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_LIGHT),
        ('PADDING', (0,0), (-1,-1), 6),
        ('VALIGN', (0,0), (-1,-1), 'TOP')
    ]))
    story.append(t_probs)
    story.append(Spacer(1, 8))

    # 3. SECTION 2: WHAT IS JENGA & STRATEGIC MISSION
    col_what = [
        Paragraph("<b>What is Jenga?</b>", card_title),
        Paragraph(
            "<b>Jenga</b> is an all-in-one Point-of-Sale and Retail ERP platform engineered specifically to solve operational fragility in fast-growing retail and wholesale businesses. "
            "It replaces fragmented cash drawers, third-party accounting subscriptions, and manual debt books with a <b>singular, resilient operating system</b>.",
            body_text
        ),
        Spacer(1, 4),
        Paragraph(
            "Built on a hybrid <b>offline-first desktop architecture</b> backed by cloud synchronization, Jenga delivers sub-second checkout speeds at the physical counter while providing owners with centralized live oversight across all branches.",
            body_text
        )
    ]

    col_aims = [
        Paragraph("<b>What Jenga Aims to Achieve</b>", card_title),
        Paragraph("• <b>Zero-Downtime Selling:</b> Empower cashiers to keep scanning and selling 100% autonomously without active internet or server dependencies.", body_bullet),
        Paragraph("• <b>Rigorous Fiscal Governance:</b> Enforce double-entry bookkeeping and mathematical shift reconciliation so not a single shilling is unaccounted for.", body_bullet),
        Paragraph("• <b>Fluid Multi-Location Logistics:</b> Connect central warehouses with retail shops through formal digital dispatch vouchers and real-time transit tracking.", body_bullet),
        Paragraph("• <b>Democratized Store Intelligence:</b> Put an AI financial and operational analyst into the hands of every merchant in English and Swahili.", body_bullet)
    ]

    t_mission = Table([[col_what, col_aims]], colWidths=[264, 267])
    t_mission.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.white),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_LIGHT),
        ('PADDING', (0,0), (-1,-1), 7),
        ('VALIGN', (0,0), (-1,-1), 'TOP')
    ]))
    story.append(t_mission)
    story.append(Spacer(1, 8))

    # 4. SECTION 3: THE 4 CORE OPERATIONAL PILLARS
    story.append(Paragraph("2. CORE ARCHITECTURAL PILLARS &amp; STRONGEST FEATURES", section_heading))

    p1 = [
        Paragraph("<b>A. Autonomous Offline-First POS Engine</b>", card_title),
        Paragraph(
            "Built on an embedded <b>SQLite engine with Write-Ahead Logging (WAL)</b> running locally on the desktop client. Cashiers scan barcodes, tender split payments (Cash, M-Pesa, Card, Credit), and issue receipts instantly with <b>zero network latency</b>.<br/>"
            "An <b>idempotent transactional outbox</b> silently queues every transaction and automatically reconciles with the cloud backend the moment connectivity resumes—guaranteeing zero duplicate charges and zero lost sales.",
            card_body
        )
    ]
    p2 = [
        Paragraph("<b>B. Central Warehouse &amp; Inter-Branch Routing</b>", card_title),
        Paragraph(
            "Enterprise-tier inventory network connecting central distribution depots and satellite branches. Supports <b>digital dispatch transfer vouchers</b> with live 'in-transit' tracking and receiving confirmation.<br/>"
            "Features automated minimum stock reorder alerts, batch and expiry date monitoring for pharmaceuticals and perishable food items, dead-stock warnings, and warehouse bin allocation to optimize store floor space.",
            card_body
        )
    ]
    p3 = [
        Paragraph("<b>C. Dual-Approval Governance &amp; Shift Audits</b>", card_title),
        Paragraph(
            "Every commercial event (sale, expense, stock write-off, refund) automatically writes balanced <b>double-entry general ledger</b> records.<br/>"
            "Cashier shift closures enforce strict mathematical reconciliation:<br/>"
            "<i>Expected Cash = Opening Float + Cash Sales + Debt Recoveries - Refunds + PayIns - PayOuts - Safe Drops</i>.<br/>"
            "<b>Maker-Checker dual authorization</b> ensures no manager can delete sales or tamper with stock without owner approval.",
            card_body
        )
    ]
    p4 = [
        Paragraph("<b>D. Customer Credit &amp; Debt Risk Management</b>", card_title),
        Paragraph(
            "Direct digital replacement for traditional paper credit books ('Madaftari ya Madeni'). Tracks individual customer debt limits, repayment logs, and aged receivables across <b>0–30, 31–60, and 60+ day buckets</b>.<br/>"
            "Features high-risk debtor flags, automated SMS debt reminders, customer statement exports, and partial settlement reconciliation so business owners maintain healthy cash flows.",
            card_body
        )
    ]

    t_pillars = Table([[p1, p2], [p3, p4]], colWidths=[264, 267])
    t_pillars.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.white),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_LIGHT),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_LIGHT),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('PADDING', (0,0), (-1,-1), 7)
    ]))
    story.append(t_pillars)

    # Clean Page Break between Page 1 and Page 2
    story.append(PageBreak())

    # =========================================================================
    # PAGE 2: AI INTELLIGENCE, COMPETITIVE MATRIX & DEPLOYMENT
    # =========================================================================
    story.append(Spacer(1, 12)) # space below running header line

    # 5. SECTION 4: JENGA AI ASSISTANT (CONVERSATIONAL STORE INTELLIGENCE)
    story.append(Paragraph("3. JENGA AI ASSISTANT: CONVERSATIONAL BUSINESS INTELLIGENCE", section_heading_p2))

    ai_left = [
        Paragraph("<b>On-Demand Retail Consultant (Gemini-Powered)</b>", ai_title),
        Paragraph(
            "Integrated directly into the POS dashboard, <b>Jenga AI</b> transforms raw transaction and inventory data into actionable executive strategy. "
            "Unlike traditional ERPs that require hiring specialized data analysts or mastering complex SQL reporting, Jenga AI converses fluently in <b>English and Swahili</b>.<br/><br/>"
            "It continuously monitors cost of goods sold (COGS), shift cash variances, dead stock, and customer purchasing velocity to deliver proactive recommendations that safeguard business profitability.",
            ai_body
        )
    ]

    ai_right = [
        Paragraph("<b>Representative Inquiries Jenga AI Answers Instantly:</b>", card_title),
        Paragraph("• <i>'Which 5 product categories yielded the lowest gross margins this week?'</i>", ai_example),
        Paragraph("• <i>'Flag cashier shifts with cash shortages greater than 15,000 TZS across all branches.'</i>", ai_example),
        Paragraph("• <i>'Analyze dead inventory in Warehouse B and recommend items for clearance discounting.'</i>", ai_example),
        Paragraph("• <i>'What is our projected stockout runway for fast-moving cooking oil at Kariakoo store?'</i>", ai_example),
        Paragraph("• <i>'Je, bidhaa gani zina madeni yaliyopitiliza siku 60 katika tawi la Mwanza?'</i>", ai_example),
        Spacer(1, 2),
        Paragraph("<b>Impact:</b> Eliminates reporting lag and enables non-technical owners to make data-backed inventory and pricing decisions in seconds.", card_body)
    ]

    t_ai_section = Table([[ai_left, ai_right]], colWidths=[264, 267])
    t_ai_section.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), HIGHLIGHT_BG),
        ('BOX', (0,0), (-1,-1), 1, BORDER_ORANGE),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_ORANGE),
        ('PADDING', (0,0), (-1,-1), 7),
        ('VALIGN', (0,0), (-1,-1), 'TOP')
    ]))
    story.append(t_ai_section)
    story.append(Spacer(1, 9))

    # 6. SECTION 5: COMPREHENSIVE COMPETITIVE DIFFERENTIATION MATRIX
    story.append(Paragraph("4. HOW JENGA DIFFERS FROM OTHER MARKET PRODUCTS", section_heading_p2))

    diff_data = [
        [
            Paragraph("<b>Evaluation Dimension</b>", table_header),
            Paragraph("<b>Standard Cloud POS</b><br/>(Shopify, Square, Loyverse)", table_header),
            Paragraph("<b>Legacy Desktop POS</b><br/>(Tally, QuickBooks, Custom)", table_header),
            Paragraph("<b>JENGA UNIFIED PLATFORM</b><br/>(Next-Gen Retail &amp; Wholesale ERP)", table_header)
        ],
        [
            Paragraph("<b>Network &amp; Uptime</b>", table_body_bold),
            Paragraph("Lags or completely halts during network cuts; requires constant high-speed Wi-Fi.", table_body),
            Paragraph("100% offline, but data remains locked to a single physical computer; zero remote visibility.", table_body),
            Paragraph("<b>Autonomous Offline-First:</b> Full offline desktop execution with zero-lag checkout + idempotent background cloud auto-sync.", table_body_jenga)
        ],
        [
            Paragraph("<b>Financial Governance</b>", table_body_bold),
            Paragraph("Basic sales receipts only; requires separate subscriptions to QuickBooks or Xero.", table_body),
            Paragraph("Complex, manual ledger entry; highly vulnerable to untracked cashier voids, discount theft, and skimming.", table_body),
            Paragraph("<b>Integrated Dual Governance:</b> Native double-entry ledgers, mathematical shift discrepancy formulas, and Maker-Checker controls.", table_body_jenga)
        ],
        [
            Paragraph("<b>Multi-Store Supply Chain</b>", table_body_bold),
            Paragraph("Simple multi-location count; lacks dispatch transit tracking, depot workflows, and bin allocation.", table_body),
            Paragraph("Disconnected store files; zero live visibility into other branches or central warehouse stock.", table_body),
            Paragraph("<b>Enterprise Warehousing:</b> Central depot routing, inter-branch transfer dispatch notes, in-transit states, and bin allocation.", table_body_jenga)
        ],
        [
            Paragraph("<b>Credit &amp; Regional Realities</b>", table_body_bold),
            Paragraph("Built for Western credit cards; clumsy handling of customer credit ledgers ('Madaftari') and M-Pesa.", table_body),
            Paragraph("Rigid customer accounts, lack of automated aging risk alerts, mobile money, or localized workflows.", table_body),
            Paragraph("<b>Tailored Market Fit:</b> Native Mobile Money (M-Pesa), automated customer debt aging tiers, risk debtor flags, and EN/SW bilingual UI.", table_body_jenga)
        ],
        [
            Paragraph("<b>Decision Intelligence</b>", table_body_bold),
            Paragraph("Static dashboards and generic metric summaries; no conversational reasoning or root-cause diagnostics.", table_body),
            Paragraph("Dense tabular balance sheets requiring chartered accountants or external auditors to interpret.", table_body),
            Paragraph("<b>Conversational Jenga AI:</b> Plain-language diagnostics for margin leaks, reorder pacing, and operational anomalies in English &amp; Swahili.", table_body_jenga)
        ],
        [
            Paragraph("<b>Total Cost of Ownership</b>", table_body_bold),
            Paragraph("High recurring monthly subscriptions per register + expensive marketplace add-on plugin fees.", table_body),
            Paragraph("High upfront license fees, annual maintenance contracts, and expensive hardware dongles.", table_body),
            Paragraph("<b>Unified Low TCO:</b> All modules (POS, ERP, Accounting, Warehousing, AI) bundled in one cost-effective platform.", table_body_jenga)
        ]
    ]

    t_diff = Table(diff_data, colWidths=[85, 148, 148, 158])
    t_diff.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), NAVY_PRIMARY),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_LIGHT),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_LIGHT),
        ('PADDING', (0,0), (-1,-1), 4.2),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BACKGROUND', (0,1), (0,-1), CARD_BG),
        ('BACKGROUND', (3,1), (3,-1), GOLD_TINT)
    ]))
    story.append(t_diff)
    story.append(Spacer(1, 9))

    # 7. SECTION 6: SYSTEM DEPLOYMENT ARCHITECTURE & TARGET SEGMENTS
    story.append(Paragraph("5. TARGET MARKET &amp; DEPLOYMENT ARCHITECTURE", section_heading_p2))

    specs_left = [
        Paragraph("<b>Target Industry Verticals</b>", card_title),
        Paragraph(
            "• <b>Supermarkets &amp; FMCG Grocers:</b> High-speed multi-lane barcode checkout, weigh scale integration, and promotional pricing.<br/>"
            "• <b>Wholesale Depots &amp; Distributors:</b> Bulk pricing tiers, customer credit limits, multi-warehouse stock fulfillment.<br/>"
            "• <b>Pharmacies &amp; Cosmetics:</b> Strict batch number tracking, expiry date alerts, and supplier purchase orders.<br/>"
            "• <b>Hardware &amp; Building Materials:</b> Multi-unit sales (pieces, boxes, bags) and contractor debt management.",
            card_body
        )
    ]

    specs_right = [
        Paragraph("<b>Multi-Device Deployment Ecosystem</b>", card_title),
        Paragraph(
            "• <b>Desktop Client (Electron):</b> High-speed register operations on Windows, macOS, and Linux with local SQLite engine.<br/>"
            "• <b>Tablet Application:</b> Floor stock taking, warehouse receiving, and mobile cashiering.<br/>"
            "• <b>Executive Mobile Dashboard:</b> Real-time sales telemetry, shift approvals, and Jenga AI chat for store owners.<br/>"
            "• <b>Enterprise Security:</b> Role-based access control (RBAC), device authorization, and immutable audit logs.",
            card_body
        )
    ]

    t_specs = Table([[specs_left, specs_right]], colWidths=[264, 267])
    t_specs.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_BG),
        ('BOX', (0,0), (-1,-1), 0.5, BORDER_LIGHT),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_LIGHT),
        ('PADDING', (0,0), (-1,-1), 6),
        ('VALIGN', (0,0), (-1,-1), 'TOP')
    ]))
    story.append(t_specs)
    story.append(Spacer(1, 8))

    # 8. SECTION 7: SUMMARY BANNER & INQUIRY CONTACT
    summary_box = [
        [
            Paragraph("<b>Summary &amp; Strategic Value:</b> Jenga transforms retail operations by combining sub-second offline resilience with enterprise-level accounting, warehousing, and AI intelligence. It eliminates costly downtime, plugs financial leaks, and scales effortlessly from a single store to nationwide retail networks.", card_body)
        ],
        [
            Paragraph("<b>Commercial Inquiries &amp; Demonstrations:</b> Sintax Tanzania • support@mainbranch.co • Tel: +255 712 345 678 • Web: https://jenga-api.sintax.tz", ai_example)
        ]
    ]
    t_summary = Table(summary_box, colWidths=[539])
    t_summary.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), BRAND_LIGHT_BG),
        ('BOX', (0,0), (-1,-1), 0.75, NAVY_PRIMARY),
        ('PADDING', (0,0), (-1,-1), 5),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE')
    ]))
    story.append(t_summary)

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Generated 2-Page PDF at: {pdf_path}")

    # Verify Page Count
    pdf_doc = pymupdf.open(pdf_path)
    page_count = len(pdf_doc)
    print(f"Total Page Count: {page_count}")
    return page_count

if __name__ == '__main__':
    count = build_2page_pdf()
