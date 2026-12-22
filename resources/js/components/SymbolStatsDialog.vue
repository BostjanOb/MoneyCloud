<script setup lang="ts">
import { VisAxis, VisPlotline, VisScatter, VisXYContainer } from '@unovis/vue';
import { computed } from 'vue';
import { Button } from '@/components/ui/button';
import type { ChartConfig } from '@/components/ui/chart';
import {
    ChartContainer,
    ChartCrosshair,
    ChartTooltip,
    ChartTooltipContent,
    componentToString,
} from '@/components/ui/chart';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    buildTransactionPriceChartData,
    countBuysBelowCurrentPrice,
    transactionPriceDomain,
    type TransactionPriceChartPoint,
    type TransactionPricePoint,
} from '@/lib/transactionPriceChart';
import { formatUnitPrice } from '@/lib/utils';

export type SymbolStatsSection = {
    title: string;
    items: { label: string; value: string; tone?: string }[];
};

type Props = {
    title: string;
    description?: string;
    sections: SymbolStatsSection[];
    purchases: TransactionPricePoint[];
    currentPrice: string;
};

const props = defineProps<Props>();
const open = defineModel<boolean>('open', { required: true });

const chartData = computed(() =>
    buildTransactionPriceChartData(props.purchases, props.currentPrice),
);

const priceDomain = computed(() => transactionPriceDomain(chartData.value));

const buysBelowCurrentPrice = computed(() =>
    countBuysBelowCurrentPrice(chartData.value),
);

const hasSells = computed(() =>
    chartData.value.some((point) => point.transactionType === 'sell'),
);

const chartConfig: ChartConfig = {
    price: { label: 'Cena transakcije', color: 'var(--chart-2)' },
    currentPrice: { label: 'Trenutna cena', color: 'var(--muted-foreground)' },
};

const crosshairYAccessors = [priceAccessor, currentPriceAccessor];
const crosshairColors = ['var(--color-price)', 'var(--color-currentPrice)'];

function xAccessor(point: TransactionPriceChartPoint): number {
    return point.timestamp;
}

function priceAccessor(point: TransactionPriceChartPoint): number {
    return point.price;
}

function currentPriceAccessor(point: TransactionPriceChartPoint): number {
    return point.currentPrice;
}

function pointColor(point: TransactionPriceChartPoint): string {
    if (point.transactionType === 'sell') {
        return 'var(--chart-4)';
    }

    return point.price < point.currentPrice
        ? 'var(--chart-2)'
        : 'var(--destructive)';
}

function pointShape(point: TransactionPriceChartPoint): string {
    return point.transactionType === 'sell' ? 'square' : 'circle';
}

function formatUnitPriceMoney(value: string | number): string {
    return `${formatUnitPrice(value)} €`;
}

function formatPrice(value: unknown): string {
    return formatUnitPriceMoney(Number(value));
}

function formatDateTick(value: number | Date): string {
    return new Intl.DateTimeFormat('sl-SI', {
        dateStyle: 'short',
    }).format(new Date(Number(value)));
}

function formatTooltipLabel(value: number | Date): string {
    return new Intl.DateTimeFormat('sl-SI', {
        dateStyle: 'short',
        timeStyle: 'short',
    }).format(new Date(Number(value)));
}
</script>

<template>
    <Dialog v-model:open="open">
        <DialogContent class="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
                <DialogTitle>{{ title }}</DialogTitle>
                <DialogDescription>
                    <template v-if="description">{{ description }} • </template>
                    Trenutna cena: {{ formatUnitPriceMoney(currentPrice) }}
                </DialogDescription>
            </DialogHeader>

            <div class="grid gap-5 sm:grid-cols-2">
                <div
                    v-for="section in sections"
                    :key="section.title"
                    class="space-y-2"
                >
                    <p
                        class="text-xs font-medium tracking-wide text-muted-foreground uppercase"
                    >
                        {{ section.title }}
                    </p>
                    <dl class="grid gap-1 text-sm">
                        <div
                            v-for="item in section.items"
                            :key="item.label"
                            class="flex items-baseline justify-between gap-4"
                        >
                            <dt class="text-muted-foreground">
                                {{ item.label }}
                            </dt>
                            <dd
                                class="font-medium tabular-nums"
                                :class="item.tone"
                            >
                                {{ item.value }}
                            </dd>
                        </div>
                    </dl>
                </div>
            </div>

            <div class="space-y-2">
                <p
                    class="text-xs font-medium tracking-wide text-muted-foreground uppercase"
                >
                    Cene transakcij vs. trenutna cena
                </p>

                <template v-if="open && chartData.length > 0">
                    <ChartContainer
                        :config="chartConfig"
                        cursor
                        class="!aspect-auto h-[240px] w-full"
                    >
                        <VisXYContainer
                            :data="chartData"
                            :y-domain="priceDomain"
                        >
                            <VisPlotline
                                :value="Number(currentPrice)"
                                color="var(--color-currentPrice)"
                                :line-width="2"
                                :line-style="[4, 4]"
                            />
                            <VisScatter
                                :x="xAccessor"
                                :y="priceAccessor"
                                :color="pointColor"
                                :shape="pointShape"
                                :size="10"
                                stroke-color="var(--background)"
                                :stroke-width="1.5"
                            />
                            <VisAxis
                                type="x"
                                :x="xAccessor"
                                :tick-format="formatDateTick"
                                :tick-line="false"
                                :domain-line="false"
                                :grid-line="false"
                            />
                            <VisAxis
                                type="y"
                                :tick-format="formatPrice"
                                :tick-line="false"
                                :domain-line="false"
                                :grid-line="true"
                            />
                            <ChartTooltip />
                            <ChartCrosshair
                                :x="xAccessor"
                                :y="crosshairYAccessors"
                                :color="crosshairColors"
                                :template="
                                    componentToString(
                                        chartConfig,
                                        ChartTooltipContent,
                                        {
                                            labelFormatter: formatTooltipLabel,
                                            valueFormatter: formatPrice,
                                        },
                                    )
                                "
                            />
                        </VisXYContainer>
                    </ChartContainer>

                    <div
                        class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground"
                    >
                        <span class="flex items-center gap-1.5">
                            <span
                                class="size-2.5 rounded-full"
                                :style="{ backgroundColor: 'var(--chart-2)' }"
                            />
                            Nakup pod trenutno ceno
                        </span>
                        <span class="flex items-center gap-1.5">
                            <span
                                class="size-2.5 rounded-full"
                                :style="{
                                    backgroundColor: 'var(--destructive)',
                                }"
                            />
                            Nakup nad trenutno ceno
                        </span>
                        <span v-if="hasSells" class="flex items-center gap-1.5">
                            <span
                                class="size-2.5"
                                :style="{ backgroundColor: 'var(--chart-4)' }"
                            />
                            Prodaja
                        </span>
                        <span class="flex items-center gap-1.5">
                            <span
                                class="h-0.5 w-4"
                                :style="{
                                    backgroundColor: 'var(--muted-foreground)',
                                }"
                            />
                            Trenutna cena
                        </span>
                    </div>

                    <p class="text-sm">
                        <span class="font-medium tabular-nums">
                            {{ buysBelowCurrentPrice.below }} od
                            {{ buysBelowCurrentPrice.total }}
                        </span>
                        nakupov je bilo pod trenutno ceno.
                    </p>
                </template>

                <p v-else class="text-sm text-muted-foreground">
                    Ni transakcij za prikaz grafa.
                </p>
            </div>

            <DialogFooter>
                <Button type="button" variant="outline" @click="open = false">
                    Zapri
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
</template>
