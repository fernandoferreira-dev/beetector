import { Component, Input, OnChanges } from '@angular/core';
import { NGX_ECHARTS_CONFIG, NgxEchartsModule } from 'ngx-echarts';
import * as echarts from 'echarts/core';
import { LineChart, BarChart } from 'echarts/charts';
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsOption, TooltipComponentFormatterCallbackParams } from 'echarts';
import { ReadingApiDto } from '../../../services/apiary.service';

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer
]);

@Component({
  selector: 'app-hive-history-chart',
  standalone: true,
  imports: [NgxEchartsModule],
  providers: [
    {
      provide: NGX_ECHARTS_CONFIG,
      useFactory: () => ({ echarts: () => Promise.resolve(echarts) })
    }
  ],
  template: `<div echarts [options]="options" class="h-72 w-full"></div>`
})
export class HiveHistoryChartComponent implements OnChanges {
  @Input() readings: ReadingApiDto[] = [];
  options: EChartsOption = {};

  ngOnChanges(): void {
    const serie = (pick: (r: ReadingApiDto) => number | null) =>
      this.readings.map(r => [r.receivedAt, pick(r)]);

    const C = {
      temp: '#e11d48',
      hum: '#10b981',
      bar: '#f59e0b',
      text: '#64748b',
      grid: '#e2e8f0',
    };

    const area = (hex: string) =>
      new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: hex + '40' }, // ~25% opacidade
        { offset: 1, color: hex + '00' },
      ]);

    this.options = {
      textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
      animationDuration: 800,
      animationEasing: 'cubicInOut',

      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0f172a',
        borderWidth: 0,
        padding: [10, 14],
        textStyle: { color: '#f8fafc', fontSize: 12 },
        extraCssText: 'border-radius:12px; box-shadow:0 10px 25px rgba(0,0,0,.25);',
        axisPointer: {
          type: 'line',
          lineStyle: { color: '#94a3b8', type: 'dashed' },
        },
        formatter: (formatterParams: TooltipComponentFormatterCallbackParams) => {
          const params = Array.isArray(formatterParams) ? formatterParams : [formatterParams];
          const firstValue = params[0]?.value;
          const timestamp = Array.isArray(firstValue) ? firstValue[0] : undefined;
          const date = timestamp == null
            ? ''
            : new Date(
              timestamp instanceof Date ? timestamp.getTime() : timestamp
            ).toLocaleString('pt-PT', {
              day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
            });
          const unit: Record<string, string> = {
            'Temperatura (°C)': '°C',
            'Humidade (%)': '%',
            'Passagens': '',
          };
          const rows = params
            .map(p => ({ param: p, value: Array.isArray(p.value) ? p.value[1] : null }))
            .filter(({ value }) => value != null)
            .map(({ param, value }) => `
               <div style="display:flex;justify-content:space-between;gap:24px;margin-top:4px">
              <span>${param.marker ?? ''} ${(param.seriesName ?? '').replace(/ \(.*\)/, '')}</span>
              <b>${value}${unit[param.seriesName ?? ''] ?? ''}</b>
            </div>`)
            .join('');
          return `<div style="color:#94a3b8;font-size:11px">${date}</div>${rows}`;
        },
      },
      legend: {
        data: ['Temperatura (°C)', 'Humidade (%)', 'Passagens'],
        bottom: 0,
        icon: 'roundRect',
        itemWidth: 14,
        itemHeight: 6,
        itemGap: 20,
        textStyle: { color: C.text, fontSize: 12 },
      },
      grid: { left: 9, right: 8, top: 36, bottom: 80, containLabel: true },
      xAxis: {
        type: 'time',
        axisLine: { lineStyle: { color: C.grid } },
        axisTick: { show: false },
        axisLabel: { color: C.text, margin: 12, hideOverlap: true },
        splitLine: { show: false },
      },
      yAxis: [
        {
          type: 'value',
          name: '°C / %',
          nameTextStyle: { color: C.text, align: 'left', padding: [0, 0, 8, 0] },
          axisLabel: { color: C.text },
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { lineStyle: { color: C.grid, type: 'dashed' } },
        },
        {
          type: 'value',
          name: 'Passagens',
          nameTextStyle: { color: C.text, align: 'right', padding: [0, 0, 8, 0] },
          minInterval: 1,
          axisLabel: { color: C.text },
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
        },
      ],
      dataZoom: [
        { type: 'inside' },
        {
          type: 'slider',
          bottom: 34,
          height: 18,
          borderColor: 'transparent',
          backgroundColor: '#f1f5f9',
          fillerColor: 'rgba(99,102,241,0.12)',
          showDataShadow: false,
          brushSelect: false,
          handleSize: '110%',
          handleStyle: { color: '#fff', borderColor: '#cbd5e1' },
          moveHandleStyle: { color: '#cbd5e1' },
          textStyle: { color: C.text, fontSize: 11 },
        },
      ],
      series: [
        {
          name: 'Temperatura (°C)',
          type: 'line',
          smooth: true,
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 8,
          lineStyle: { width: 2.5, color: C.temp },
          itemStyle: { color: C.temp, borderColor: '#fff', borderWidth: 2 },
          areaStyle: { color: area(C.temp) },
          emphasis: { focus: 'series' },
          data: serie(r => r.temperature),
        },
        {
          name: 'Humidade (%)',
          type: 'line',
          smooth: true,
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 8,
          lineStyle: { width: 2.5, color: C.hum },
          itemStyle: { color: C.hum, borderColor: '#fff', borderWidth: 2 },
          areaStyle: { color: area(C.hum) },
          emphasis: { focus: 'series' },
          data: serie(r => r.humidityPct),
        },
        {
          name: 'Passagens',
          type: 'bar',
          yAxisIndex: 1,
          barMaxWidth: 14,
          barMinHeight: 2,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(245,158,11,0.85)' },
              { offset: 1, color: 'rgba(245,158,11,0.35)' },
            ]),
          },
          emphasis: { itemStyle: { color: C.bar } },
          data: serie(r => r.beeBalance),
        },
      ],
    };
  }
}