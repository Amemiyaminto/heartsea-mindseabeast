"""Render the same technical topology as PNG, embedded-font PDF and editable SVG."""
from pathlib import Path
import argparse, html, math
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import landscape, A4

parser=argparse.ArgumentParser()
parser.add_argument('--font-dir',type=Path,required=True)
parser.add_argument('--output',type=Path,default=Path('outputs/topology'))
args=parser.parse_args();out=args.output.resolve();out.mkdir(parents=True,exist_ok=True)
fonts=args.font_dir.resolve();W,H=1440,1100;S=2
paper='#fcfaf7';ink='#51475f';muted='#706575';stroke='#bba98b';line='#897494'
nodes=[
 ('client',(500,100,940,245),['手機／電腦瀏覽器','原生 HTML・CSS・JavaScript','響應式互動與結果呈現'],'#f2eaf2'),
 ('local',(35,100,395,245),['裝置暫存／主動匯出','草稿・待儲存佇列','PNG・Markdown・JSON'],'#fff7e8'),
 ('worker',(75,330,555,460),['Sites／Cloudflare Worker','公開網頁與同來源 /api 代理'],'#fff7e8'),
 ('auth',(880,330,1360,460),['Supabase Auth','登入、驗證會員與發出權杖'],'#eaf0f5'),
 ('edge',(75,610,555,740),['Supabase Edge Function','驗證身分、檢查權限、後端計分'],'#f2eaf2'),
 ('rpc',(650,610,950,740),['固定操作 RPC v4','原子交易・版本與刪除保護'],'#fff7e8'),
 ('provider',(1010,610,1385,740),['Google／Email','OAuth／Magic Link','Email 目前限團隊測試'],'#fff7e8'),
 ('db',(445,860,1095,985),['Supabase PostgreSQL','heartsea schema・RLS','題庫・逐題作答・結果快照'],'#eaf0f5')
]
edges=[
 ([(500,170),(395,170)],'暫存／匯出',(399,198)),
 ([(625,245),(625,280),(315,280),(315,330)],'HTTPS API＋會員權杖',(165,295)),
 ([(830,245),(830,280),(1120,280),(1120,330)],'登入／取得權杖',(925,295)),
 ([(315,460),(315,610)],'固定目的地代理',(85,515)),
 ([(485,610),(485,545),(1050,545),(1050,460)],'向 Auth 驗證會員身分',(570,500)),
 ([(1200,460),(1200,610)],'外部驗證／寄信',(1214,510)),
 ([(555,675),(650,675)],'服務專用權限',(555,578)),
 ([(800,740),(800,860)],'固定操作・資料歸屬限制',(817,790))
]
notes=[
 '實線表示執行期請求，回應沿原路返回；不代表瀏覽器可直接存取資料庫。',
 '發布流程：GitHub（Private）→ Codex Cloud 建置 → Sites；後端改動才另發布 Edge。',
 '公開網頁與私人紀錄分開控管；D1 僅供回復，不在主要資料路徑。圖中不含任何憑證。'
]
im=Image.new('RGB',(W*S,H*S),paper);draw=ImageDraw.Draw(im)
pdfmetrics.registerFont(TTFont('NotoTopology',str(fonts/'NotoSansTC-regular.ttf')))
pdfmetrics.registerFont(TTFont('NotoTopologyBold',str(fonts/'NotoSansTC-bold.ttf')))
page=landscape(A4);c=canvas.Canvas(str(out/'心海獸_系統拓撲圖.pdf'),pagesize=page)
c.setTitle('心海獸｜網站系統拓撲圖');c.setAuthor('心海獸專案')
scale=min((page[0]-36)/W,(page[1]-36)/H);left=(page[0]-W*scale)/2;bottom=(page[1]-H*scale)/2
c.translate(left,bottom);c.scale(scale,scale)
c.setFillColor(HexColor(paper));c.rect(0,0,W,H,fill=1,stroke=0)
svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title description">',
 '<title id="title">心海獸網站系統拓撲圖</title>',
 '<desc id="description">瀏覽器透過 Sites Worker 與 Supabase Auth 使用網站，會員 API 經 Edge、固定 RPC 與 PostgreSQL；裝置暫存和使用者匯出分開。</desc>',
 f'<rect width="{W}" height="{H}" fill="{paper}"/>']
def font(size,bold=False):return ImageFont.truetype(str(fonts/('NotoSansTC-bold.ttf' if bold else 'NotoSansTC-regular.ttf')),int(size*S))
def text(x,y,value,size=24,bold=False,color=ink,center=False,back=False):
 f=font(size,bold);anchor='mt' if center else 'lt'
 draw.text((x*S,y*S),value,font=f,fill=color,anchor=anchor,stroke_width=4*S if back else 0,stroke_fill=paper)
 pdf_font='NotoTopologyBold' if bold else 'NotoTopology';tw=pdfmetrics.stringWidth(value,pdf_font,size);tx=x-tw/2 if center else x
 if back:
  c.setFillColor(HexColor(paper));c.rect(tx-4,H-y-size-3,tw+8,size+8,fill=1,stroke=0)
 c.setFillColor(HexColor(color));c.setFont(pdf_font,size);c.drawString(tx,H-y-size*.88,value)
 svg.append(f'<text x="{x}" y="{y}" dominant-baseline="text-before-edge" text-anchor="{"middle" if center else "start"}" font-family="Noto Sans TC,Microsoft JhengHei,sans-serif" font-size="{size}" font-weight="{700 if bold else 400}" fill="{color}"'+(f' paint-order="stroke" stroke="{paper}" stroke-width="8" stroke-linejoin="round"' if back else '')+'>'+html.escape(value)+'</text>')
def box(rect,fill):
 x1,y1,x2,y2=rect;draw.rounded_rectangle(tuple(v*S for v in rect),radius=17*S,fill=fill,outline=stroke,width=2*S)
 c.setStrokeColor(HexColor(stroke));c.setLineWidth(1.7);c.setFillColor(HexColor(fill));c.roundRect(x1,H-y2,x2-x1,y2-y1,17,fill=1,stroke=1)
 svg.append(f'<rect x="{x1}" y="{y1}" width="{x2-x1}" height="{y2-y1}" rx="17" fill="{fill}" stroke="{stroke}" stroke-width="1.7"/>')
def arrow(points):
 draw.line([(x*S,y*S) for x,y in points],fill=line,width=3*S,joint='curve')
 c.setStrokeColor(HexColor(line));c.setLineWidth(2.5);p=c.beginPath();p.moveTo(points[0][0],H-points[0][1])
 for x,y in points[1:]:p.lineTo(x,H-y)
 c.drawPath(p)
 x,y=points[-1];px,py=points[-2];angle=math.atan2(y-py,x-px)
 triangle=[(x,y),(x-13*math.cos(angle)+7*math.sin(angle),y-13*math.sin(angle)-7*math.cos(angle)),(x-13*math.cos(angle)-7*math.sin(angle),y-13*math.sin(angle)+7*math.cos(angle))]
 draw.polygon([(a*S,b*S) for a,b in triangle],fill=line)
 c.setFillColor(HexColor(line));p=c.beginPath();p.moveTo(triangle[0][0],H-triangle[0][1])
 for a,b in triangle[1:]:p.lineTo(a,H-b)
 p.close();c.drawPath(p,fill=1,stroke=0)
 svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in points)+f'" fill="none" stroke="{line}" stroke-width="2.5"/>')
 svg.append('<polygon points="'+' '.join(f'{a},{b}' for a,b in triangle)+f'" fill="{line}"/>')
text(50,20,'心海獸｜網站系統拓撲圖',34,True)
text(50,65,'原生前端・公開網站・會員驗證・帳號紀錄',21,color=muted)
for points,label,xy in edges:arrow(points)
for _,rect,lines,fill in nodes:
 box(rect,fill);x1,y1,x2,y2=rect;top=(y1+y2)/2-len(lines)*37/2
 for i,value in enumerate(lines):
  size=28 if i==0 else 24
  while pdfmetrics.stringWidth(value,'NotoTopologyBold' if i==0 else 'NotoTopology',size)>x2-x1-28:size-=1
  text((x1+x2)/2,top+i*37,value,size,i==0,center=True)
for _,label,(x,y) in edges:text(x,y,label,19 if label=='暫存／匯出' else 21,color=muted,back=True)
for i,value in enumerate(notes):text(50,1005+i*29,value,19,color=muted)
c.showPage();c.save();im.save(out/'心海獸_系統拓撲圖.png',optimize=True,dpi=(220,220))
svg.append('</svg>');(out/'心海獸_系統拓撲圖.svg').write_text('\n'.join(svg))
print('Created PNG (2880 × 2200), vector PDF and editable SVG in',out)
